import { env, isSmtpConfigured } from "../config/env";

async function createTransport() {
  if (!isSmtpConfigured()) {
    return null;
  }
  const nodemailer = await import("nodemailer");
  return nodemailer.default.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? 587,
    secure: env.SMTP_SECURE ?? false,
    auth:
      env.SMTP_USER && env.SMTP_PASS
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS }
        : undefined,
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
  username: string;
  resetCode?: string;
}): Promise<void> {
  const transport = await createTransport();
  if (!transport || !env.SMTP_FROM) {
    throw new Error("SMTP no configurado");
  }

  await transport.sendMail({
    from: env.SMTP_FROM,
    to: params.to,
    subject: "Restablecer contraseña — Inventario RYM",
    text: [
      `Hola ${params.username},`,
      "",
      "Recibimos una solicitud para restablecer tu contraseña.",
      params.resetCode ? `Código: ${params.resetCode}` : "",
      `Enlace (válido 1 hora): ${params.resetUrl}`,
      "",
      "Si no solicitaste este cambio, ignora este correo.",
    ]
      .filter((line) => line.length > 0)
      .join("\n"),
    html: `
      <p>Hola <strong>${params.username}</strong>,</p>
      <p>Recibimos una solicitud para restablecer tu contraseña.</p>
      ${params.resetCode ? `<p>Código: <strong>${params.resetCode}</strong></p>` : ""}
      <p><a href="${params.resetUrl}">Restablecer contraseña</a></p>
      <p style="color:#666;font-size:12px;">Expira en 1 hora. Si no solicitaste este cambio, ignora este mensaje.</p>
    `,
  });
}
