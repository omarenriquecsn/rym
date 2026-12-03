import { prisma } from "../config/database";

export async function findUserByUsername(username: string) {
  return prisma.user.findUnique({ where: { username } });
}

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

export async function findUserById(id: string) {
  return prisma.user.findUnique({ where: { id } });
}

/**
 * Resuelve usuario por nombre de usuario, correo completo o parte local del correo.
 */
export async function findUserByLoginIdentifier(identifier: string) {
  const raw = identifier.trim();
  if (raw.length === 0) {
    return null;
  }

  const byUsername = await findUserByUsername(raw);
  if (byUsername) {
    return byUsername;
  }

  if (raw.includes("@")) {
    const byEmail = await findUserByEmail(raw.toLowerCase());
    if (byEmail) {
      return byEmail;
    }
    const localPart = raw.split("@")[0]?.trim();
    if (localPart && localPart.length > 0) {
      return findUserByUsername(localPart);
    }
  }

  return null;
}

export async function updateUserPassword(
  userId: string,
  passwordHash: string
): Promise<void> {
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });
}
