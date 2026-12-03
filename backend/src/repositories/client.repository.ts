import { prisma } from "../config/database";

export async function findManyClients() {
  return prisma.client.findMany({ orderBy: { name: "asc" } });
}

export async function createClient(data: {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}) {
  return prisma.client.create({ data });
}
