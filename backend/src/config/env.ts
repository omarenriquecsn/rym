import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1, "DATABASE_URL es obligatoria"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET debe tener al menos 16 caracteres"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  /** Solo necesarias para `npm run seed`; el runtime no las usa. */
  ADMIN_USERNAME: z.string().min(1).optional(),
  ADMIN_PASSWORD: z.string().min(1).optional(),
  /** URL pública del frontend (enlace de recuperación de contraseña). */
  APP_PUBLIC_URL: z.string().url().optional(),
  /** Correo donde llegan los enlaces de recuperación si el usuario no tiene email en BD. */
  ADMIN_EMAIL: z.string().email().optional(),
  /**
   * Recuperación de contraseña: `screen` muestra código en la app (sin correo);
   * `smtp` intenta enviar por correo si está configurado.
   */
  PASSWORD_RESET_MODE: z.enum(["screen", "smtp"]).default("screen"),
  SMTP_HOST: z.string().min(1).optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_SECURE: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v === "true"),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().email().optional(),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const msg = parsed.error.flatten().fieldErrors;
  console.error("Variables de entorno inválidas:", msg);
  throw new Error("Configuración de entorno inválida");
}

export const env = parsed.data;

export function isSmtpConfigured(): boolean {
  return Boolean(env.SMTP_HOST && env.SMTP_FROM);
}

export function usesScreenPasswordReset(): boolean {
  return env.PASSWORD_RESET_MODE === "screen";
}
