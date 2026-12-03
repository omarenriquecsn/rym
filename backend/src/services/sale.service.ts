import { Prisma } from "@prisma/client";
import { prisma } from "../config/database";
import * as saleRepository from "../repositories/sale.repository";
import type {
  CreateSaleInput,
  SaleDetailView,
  SaleListRowView,
} from "../interfaces/sale.interface";
import { AppError } from "../interfaces/errors";
import { decimalToString } from "../utils/decimal";

/**
 * Registra una venta: descuenta stock y calcula ganancia neta por unidad
 * (precio unitario cobrado − precio_compra) × cantidad.
 */
export async function registerSale(
  input: CreateSaleInput
): Promise<SaleDetailView> {
  const sale = await prisma.$transaction(async (tx) => {
    const product = await tx.product.findUnique({
      where: { id: input.productId },
    });
    if (!product) {
      throw new AppError("Producto no encontrado", 404);
    }
    if (input.quantity <= 0) {
      throw new AppError("La cantidad debe ser mayor a cero", 400);
    }
    if (product.stock < input.quantity) {
      throw new AppError("Stock insuficiente", 400);
    }

    if (input.clientId) {
      const client = await tx.client.findUnique({
        where: { id: input.clientId },
      });
      if (!client) {
        throw new AppError("Cliente no encontrado", 404);
      }
    }

    const precioUnitario = input.precioUnitario
      ? new Prisma.Decimal(input.precioUnitario)
      : product.precio_venta;
    if (precioUnitario.lessThan(0)) {
      throw new AppError("El precio unitario no puede ser negativo", 400);
    }

    const qty = new Prisma.Decimal(input.quantity);
    const total = precioUnitario.mul(qty);
    const gananciaNeta = precioUnitario.sub(product.precio_compra).mul(qty);

    await tx.product.update({
      where: { id: product.id },
      data: { stock: { decrement: input.quantity } },
    });

    return tx.sale.create({
      data: {
        productId: product.id,
        clientId: input.clientId ?? null,
        quantity: input.quantity,
        precioUnitario,
        precioCompraUnit: product.precio_compra,
        total,
        gananciaNeta,
      },
    });
  });

  return {
    id: sale.id,
    productId: sale.productId,
    clientId: sale.clientId,
    quantity: sale.quantity,
    precioUnitario: decimalToString(sale.precioUnitario),
    precioCompraUnit: decimalToString(sale.precioCompraUnit),
    total: decimalToString(sale.total),
    gananciaNeta: decimalToString(sale.gananciaNeta),
    createdAt: sale.createdAt.toISOString(),
  };
}

/**
 * Listado reciente de ventas (una fila por línea de venta en BD).
 */
export async function listSales(limit = 500): Promise<SaleListRowView[]> {
  const rows = await saleRepository.findManySales(limit);
  return rows.map((row) => ({
    id: row.id,
    productId: row.productId,
    productName: row.product.name,
    productSku: row.product.sku,
    currency: row.product.currency ?? "USD",
    clientId: row.clientId,
    quantity: row.quantity,
    precioUnitario: decimalToString(row.precioUnitario),
    precioCompraUnit: decimalToString(row.precioCompraUnit),
    total: decimalToString(row.total),
    gananciaNeta: decimalToString(row.gananciaNeta),
    createdAt: row.createdAt.toISOString(),
  }));
}
