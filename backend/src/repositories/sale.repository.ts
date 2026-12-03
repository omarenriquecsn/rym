import { prisma } from "../config/database";

/**
 * Listado de ventas (consultas directas a BD).
 * La creación con descuento de stock vive en `sale.service` por la transacción.
 */
export async function findManySales(limit = 100) {
  return prisma.sale.findMany({
    orderBy: { createdAt: "desc" },
    take: Math.min(500, Math.max(1, limit)),
    include: {
      product: { select: { id: true, name: true, sku: true, currency: true } },
      client: { select: { id: true, name: true } },
    },
  });
}
