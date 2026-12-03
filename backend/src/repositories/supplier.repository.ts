import { prisma } from "../config/database";

export async function findManySuppliers() {
  return prisma.supplier.findMany({ orderBy: { name: "asc" } });
}

export async function createSupplier(data: {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}) {
  return prisma.supplier.create({ data });
}
