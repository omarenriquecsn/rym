import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const adminEmail = process.env.ADMIN_EMAIL?.trim() || null;

  if (!username || !password) {
    throw new Error(
      "Defina ADMIN_USERNAME y ADMIN_PASSWORD en .env antes de ejecutar el seed."
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.user.upsert({
    where: { username },
    update: { passwordHash, email: adminEmail },
    create: { username, passwordHash, email: adminEmail },
  });

  console.log(`Usuario administrador listo: ${username}`);
}

main()
  .catch((e: unknown) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
