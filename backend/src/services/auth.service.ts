import jwt, { type SignOptions } from "jsonwebtoken";
import { env, isSmtpConfigured, usesScreenPasswordReset } from "../config/env";
import * as passwordResetRepository from "../repositories/passwordReset.repository";
import * as userRepository from "../repositories/user.repository";
import type { LoginSuccessResponse } from "../interfaces/auth.interface";
import { AppError } from "../interfaces/errors";
import {
  assertPasswordStrength,
  generateResetCode,
  generateResetToken,
  hashPassword,
  hashResetToken,
  isShortResetCode,
  normalizeResetCredential,
  verifyPassword,
} from "../utils/password";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const RESET_EXPIRES_MINUTES = 60;

export interface PasswordResetRequestResult {
  message: string;
  delivery: "screen" | "email";
  resetCode?: string;
  resetUrl?: string;
  expiresInMinutes: number;
}

function userEmailForNotifications(user: {
  email: string | null;
  username: string;
}): string | null {
  return user.email ?? env.ADMIN_EMAIL ?? null;
}

function buildResetUrl(credential: string): string {
  const base = env.APP_PUBLIC_URL?.replace(/\/$/, "") ?? "http://localhost:5173";
  const param = isShortResetCode(credential)
    ? `code=${encodeURIComponent(credential)}`
    : `token=${encodeURIComponent(credential)}`;
  return `${base}/reset-password?${param}`;
}

function hashCredential(credential: string): string {
  const normalized = isShortResetCode(credential)
    ? normalizeResetCredential(credential)
    : credential.trim();
  return hashResetToken(normalized);
}

export async function login(
  usernameOrEmail: string,
  password: string
): Promise<LoginSuccessResponse> {
  const user = await userRepository.findUserByLoginIdentifier(usernameOrEmail);
  if (!user) {
    throw new AppError("Credenciales inválidas", 401);
  }

  const isPasswordValid = await verifyPassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError("Credenciales inválidas", 401);
  }

  const accessToken = jwt.sign(
    { sub: user.id, username: user.username },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN } as SignOptions
  );

  return {
    user: {
      id: user.id,
      email: user.email ?? `${user.username}@inventario-rym.local`,
      fullName: user.username,
      role: "admin",
      createdAt: user.createdAt.toISOString(),
    },
    tokens: {
      accessToken,
      tokenType: "Bearer",
      expiresIn: env.JWT_EXPIRES_IN,
    },
  };
}

export async function getCurrentUser(userId: string): Promise<{
  id: string;
  email: string;
  fullName: string;
  role: "admin" | "seller" | "warehouse";
  createdAt: string;
}> {
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new AppError("Usuario no encontrado", 404);
  }
  return {
    id: user.id,
    email: user.email ?? `${user.username}@inventario-rym.local`,
    fullName: user.username,
    role: "admin",
    createdAt: user.createdAt.toISOString(),
  };
}

/**
 * Solicita recuperación. Sin SMTP: devuelve código y enlace en la respuesta (solo si el usuario existe).
 */
export async function requestPasswordReset(
  usernameOrEmail: string
): Promise<PasswordResetRequestResult> {
  const genericMessage =
    "Si el usuario es correcto, se mostrará un código de recuperación. Guárdalo: solo se muestra una vez.";

  const user = await userRepository.findUserByLoginIdentifier(usernameOrEmail);
  if (!user) {
    return {
      message: genericMessage,
      delivery: usesScreenPasswordReset() ? "screen" : "email",
      expiresInMinutes: RESET_EXPIRES_MINUTES,
    };
  }

  const useScreen = usesScreenPasswordReset();
  const plainCredential = useScreen ? generateResetCode() : generateResetToken();
  const tokenHash = hashCredential(plainCredential);
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

  await passwordResetRepository.deleteActiveTokensForUser(user.id);
  await passwordResetRepository.createPasswordResetToken({
    userId: user.id,
    tokenHash,
    expiresAt,
  });

  const resetUrl = buildResetUrl(plainCredential);

  if (!useScreen && isSmtpConfigured()) {
    const notifyEmail = userEmailForNotifications(user);
    if (notifyEmail) {
      try {
        const { sendPasswordResetEmail } = await import("./mail.service");
        await sendPasswordResetEmail({
          to: notifyEmail,
          resetUrl,
          username: user.username,
          resetCode: isShortResetCode(plainCredential)
            ? plainCredential
            : undefined,
        });
        return {
          message:
            "Revisa tu correo. Si no llega en unos minutos, vuelve a solicitar el código.",
          delivery: "email",
          expiresInMinutes: RESET_EXPIRES_MINUTES,
        };
      } catch {
        console.error("[auth] Falló el envío por SMTP; usando entrega en pantalla.");
      }
    }
  }

  return {
    message:
      "Usa este código en la pantalla de restablecimiento. Expira en 1 hora. No lo compartas.",
    delivery: "screen",
    resetCode: useScreen ? plainCredential : undefined,
    resetUrl,
    expiresInMinutes: RESET_EXPIRES_MINUTES,
  };
}

export async function resetPasswordWithCredential(
  credential: string,
  newPassword: string
): Promise<{ message: string }> {
  try {
    assertPasswordStrength(newPassword);
  } catch (e) {
    throw new AppError(
      e instanceof Error ? e.message : "Contraseña inválida",
      400
    );
  }

  const trimmed = credential.trim();
  if (trimmed.length === 0) {
    throw new AppError("Código o enlace inválido", 400);
  }

  const tokenHash = hashCredential(trimmed);
  const row = await passwordResetRepository.findValidTokenByHash(tokenHash);
  if (!row) {
    throw new AppError("El código no es válido o ya expiró", 400);
  }

  const passwordHash = await hashPassword(newPassword);
  await userRepository.updateUserPassword(row.userId, passwordHash);
  await passwordResetRepository.markTokenUsed(row.id);
  await passwordResetRepository.deleteActiveTokensForUser(row.userId);

  return { message: "Contraseña actualizada. Ya puedes iniciar sesión." };
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ message: string }> {
  const user = await userRepository.findUserById(userId);
  if (!user) {
    throw new AppError("Usuario no encontrado", 404);
  }

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError("La contraseña actual no es correcta", 400);
  }

  try {
    assertPasswordStrength(newPassword);
  } catch (e) {
    throw new AppError(
      e instanceof Error ? e.message : "Contraseña inválida",
      400
    );
  }

  if (currentPassword === newPassword) {
    throw new AppError(
      "La nueva contraseña debe ser distinta a la actual",
      400
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await userRepository.updateUserPassword(userId, passwordHash);
  try {
    await passwordResetRepository.deleteActiveTokensForUser(userId);
  } catch (cleanupError) {
    console.warn("[auth] Contraseña actualizada; no se limpiaron tokens de recuperación:", cleanupError);
  }

  return { message: "Contraseña actualizada correctamente." };
}
