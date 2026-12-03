import type { Request, Response } from "express";
import { z } from "zod";
import * as authService from "../services/auth.service";

const loginBodySchema = z.object({
  username: z.string().min(1, "Usuario requerido").optional(),
  email: z.string().min(1, "Correo requerido").optional(),
  password: z.string().min(1, "Contraseña requerida"),
});

const identifierSchema = z.object({
  username: z.string().min(1).optional(),
  email: z.string().min(1).optional(),
});

const resetPasswordSchema = z
  .object({
    token: z.string().min(1).optional(),
    code: z.string().min(1).optional(),
    password: z.string().min(8, "Mínimo 8 caracteres"),
    confirmPassword: z.string().min(8),
  })
  .refine((data) => Boolean(data.token?.trim() || data.code?.trim()), {
    message: "Indica el código o el enlace de recuperación",
  });

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Contraseña actual requerida"),
  newPassword: z.string().min(8, "Mínimo 8 caracteres"),
  confirmPassword: z.string().min(8),
});

function parseIdentifier(body: z.infer<typeof identifierSchema>): string | null {
  const value = body.username ?? body.email;
  return value?.trim() || null;
}

export async function postLogin(req: Request, res: Response): Promise<void> {
  const parsed = loginBodySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Datos inválidos",
      issues: parsed.error.flatten(),
    });
    return;
  }

  const usernameOrEmail = parsed.data.username ?? parsed.data.email;
  if (!usernameOrEmail) {
    res.status(400).json({
      success: false,
      message: "Debes enviar username o email",
    });
    return;
  }
  const result = await authService.login(usernameOrEmail, parsed.data.password);
  res.status(200).json({ success: true, data: result });
}

export async function getMe(req: Request, res: Response): Promise<void> {
  if (!req.user?.sub) {
    res.status(401).json({ success: false, message: "Token requerido" });
    return;
  }
  const data = await authService.getCurrentUser(req.user.sub);
  res.status(200).json({ success: true, data });
}

export async function postForgotPassword(
  req: Request,
  res: Response
): Promise<void> {
  const parsed = identifierSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Indica tu usuario o correo",
      issues: parsed.error.flatten(),
    });
    return;
  }
  const identifier = parseIdentifier(parsed.data);
  if (!identifier) {
    res.status(400).json({
      success: false,
      message: "Indica tu usuario o correo",
    });
    return;
  }
  const data = await authService.requestPasswordReset(identifier);
  res.status(200).json({ success: true, data });
}

export async function postResetPassword(
  req: Request,
  res: Response
): Promise<void> {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Datos inválidos",
      issues: parsed.error.flatten(),
    });
    return;
  }
  if (parsed.data.password !== parsed.data.confirmPassword) {
    res.status(400).json({
      success: false,
      message: "Las contraseñas no coinciden",
    });
    return;
  }
  const credential = parsed.data.code ?? parsed.data.token ?? "";
  const data = await authService.resetPasswordWithCredential(
    credential,
    parsed.data.password
  );
  res.status(200).json({ success: true, data });
}

export async function postChangePassword(
  req: Request,
  res: Response
): Promise<void> {
  if (!req.user?.sub) {
    res.status(401).json({ success: false, message: "Token requerido" });
    return;
  }
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      message: "Datos inválidos",
      issues: parsed.error.flatten(),
    });
    return;
  }
  if (parsed.data.newPassword !== parsed.data.confirmPassword) {
    res.status(400).json({
      success: false,
      message: "Las contraseñas nuevas no coinciden",
    });
    return;
  }
  const data = await authService.changePassword(
    req.user.sub,
    parsed.data.currentPassword,
    parsed.data.newPassword
  );
  res.status(200).json({ success: true, data });
}
