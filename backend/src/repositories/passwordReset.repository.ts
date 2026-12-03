import { prisma } from "../config/database";
import { AppError } from "../interfaces/errors";

function delegate() {
  const model = prisma.passwordResetToken;
  if (!model) {
    throw new AppError(
      "Cliente Prisma desactualizado. En el servidor ejecuta: cd backend && npm install && npx prisma generate && reinicia la API (pm2 restart).",
      503
    );
  }
  return model;
}

export async function deleteActiveTokensForUser(userId: string): Promise<void> {
  await delegate().deleteMany({
    where: { userId, usedAt: null },
  });
}

export async function createPasswordResetToken(data: {
  userId: string;
  tokenHash: string;
  expiresAt: Date;
}) {
  return delegate().create({ data });
}

export async function findValidTokenByHash(tokenHash: string) {
  return delegate().findFirst({
    where: {
      tokenHash,
      usedAt: null,
      expiresAt: { gt: new Date() },
    },
    include: { user: true },
  });
}

export async function markTokenUsed(id: string): Promise<void> {
  await delegate().update({
    where: { id },
    data: { usedAt: new Date() },
  });
}
