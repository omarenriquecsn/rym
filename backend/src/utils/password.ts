import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";

const BCRYPT_ROUNDS = 12;
const RESET_TOKEN_BYTES = 32;
/** Sin 0/O, 1/I para lectura manual y escaneo. */
const RESET_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function hashResetToken(plainToken: string): string {
  return createHash("sha256").update(plainToken).digest("hex");
}

export function generateResetToken(): string {
  return randomBytes(RESET_TOKEN_BYTES).toString("hex");
}

/** Código legible de 8 caracteres (formato XXXX-XXXX). */
export function generateResetCode(): string {
  const bytes = randomBytes(8);
  let raw = "";
  for (let i = 0; i < 8; i += 1) {
    raw += RESET_CODE_ALPHABET[bytes[i]! % RESET_CODE_ALPHABET.length];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

export function normalizeResetCredential(input: string): string {
  return input.replace(/[\s-]/g, "").toUpperCase();
}

export function isShortResetCode(input: string): boolean {
  const normalized = normalizeResetCredential(input);
  return (
    normalized.length === 8 && /^[A-Z2-9]+$/.test(normalized)
  );
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  plain: string,
  passwordHash: string
): Promise<boolean> {
  return bcrypt.compare(plain, passwordHash);
}

export function assertPasswordStrength(password: string): void {
  if (password.length < 8) {
    throw new Error("La contraseña debe tener al menos 8 caracteres");
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error("La contraseña debe incluir letras y números");
  }
}
