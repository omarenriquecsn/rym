import { Prisma } from "@prisma/client";
import * as productRepository from "../repositories/product.repository";
import type {
  CreateProductInput,
  ProductFullView,
  PublicProductView,
  UpdateProductInput,
  PaginatedResponse,
  PaginatedResponsePublic
} from "../interfaces/product.interface";
import type { ListProductsQuery } from "../interfaces/filter.interface";
import { AppError } from "../interfaces/errors";
import { decimalToString } from "../utils/decimal";

function mapPublic(row: {
  id: string;
  name: string;
  sku: string | null;
  imageUrl?: string | null;
  barcode?: string | null;
  ubicacion?: string | null;
  description?: string | null;
  vehicleBrand?: string | null;
  sparePartBrand?: string | null;
  currency?: string;
  minStock?: number;
  category: string | null;
  stock: number;
  precio_venta: { toString(): string };
}): PublicProductView {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    imageUrl: row.imageUrl ?? null,
    barcode: row.barcode ?? null,
    ubicacion: row.ubicacion ?? null,
    description: row.description ?? null,
    vehicleBrand: row.vehicleBrand ?? null,
    sparePartBrand: row.sparePartBrand ?? null,
    currency: row.currency ?? "USD",
    minStock: row.minStock ?? 0,
    category: row.category,
    stock: row.stock,
    precio_venta: decimalToString(row.precio_venta),
  };
}

function mapFull(row: {
  id: string;
  name: string;
  sku: string | null;
  imageUrl?: string | null;
  barcode?: string | null;
  ubicacion?: string | null;
  description?: string | null;
  vehicleBrand?: string | null;
  sparePartBrand?: string | null;
  currency?: string;
  minStock?: number;
  category: string | null;
  stock: number;
  precio_compra: { toString(): string };
  precio_venta: { toString(): string };
  supplierId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ProductFullView {
  return {
    id: row.id,
    name: row.name,
    sku: row.sku,
    imageUrl: row.imageUrl ?? null,
    barcode: row.barcode ?? null,
    ubicacion: row.ubicacion ?? null,
    description: row.description ?? null,
    vehicleBrand: row.vehicleBrand ?? null,
    sparePartBrand: row.sparePartBrand ?? null,
    currency: row.currency ?? "USD",
    minStock: row.minStock ?? 0,
    category: row.category,
    stock: row.stock,
    precio_compra: decimalToString(row.precio_compra),
    precio_venta: decimalToString(row.precio_venta),
    supplierId: row.supplierId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listPublicProducts(
  query: ListProductsQuery
): Promise<PaginatedResponsePublic> {
  const rows = await productRepository.findManyProductsPublic(query);
  return {
    ...rows,
     items: rows.items.map((row) =>
      mapPublic(row as unknown as Parameters<typeof mapPublic>[0])
    ),
    
  };
}

export async function listProductsFull(
  query: ListProductsQuery
): Promise<PaginatedResponse> {
  const rows = await productRepository.findManyProductsFull(query);
  return {
    ...rows,
    items: rows.items.map((row) =>
      mapFull(row as unknown as Parameters<typeof mapFull>[0])
    ),
    normalStockCount: Number(rows.normalStockCount),
  };
}




export async function getProductByIdFull(id: string): Promise<ProductFullView> {
  const row = await productRepository.findProductByIdFull(id);
  if (!row) {
    throw new AppError("Producto no encontrado", 404);
  }
  return mapFull(row as unknown as Parameters<typeof mapFull>[0]);
}

export async function getProductByBarcodeFull(
  barcode: string
): Promise<ProductFullView> {
  const row = await productRepository.findProductByBarcodeFull(barcode);
  if (!row) {
    throw new AppError("No hay producto con ese código de barras", 404);
  }
  return mapFull(row as unknown as Parameters<typeof mapFull>[0]);
}

export async function createProduct(
  input: CreateProductInput
): Promise<ProductFullView> {
  const createData = {
    name: input.name,
    sku: input.sku ?? null,
    imageUrl: input.imageUrl ?? null,
    barcode: input.barcode ?? null,
    ubicacion: input.ubicacion ?? null,
    description: input.description ?? null,
    vehicleBrand: input.vehicleBrand ?? null,
    sparePartBrand: input.sparePartBrand ?? null,
    currency: input.currency ?? "USD",
    minStock: input.minStock ?? 0,
    category: input.category ?? null,
    stock: input.stock ?? 0,
    precio_compra: new Prisma.Decimal(input.precio_compra),
    precio_venta: new Prisma.Decimal(input.precio_venta),
    supplierId: input.supplierId ?? null,
  } as Prisma.ProductUncheckedCreateInput;
  const created = await productRepository.createProduct(createData);
  return getProductByIdFull(created.id);
}

export async function updateProduct(
  id: string,
  input: UpdateProductInput
): Promise<ProductFullView> {
  const existing = await productRepository.findProductByIdFull(id);
  if (!existing) {
    throw new AppError("Producto no encontrado", 404);
  }

  const data: Prisma.ProductUncheckedUpdateInput & Record<string, unknown> = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.sku !== undefined) data.sku = input.sku;
  if (input.imageUrl !== undefined) data.imageUrl = input.imageUrl;
  if (input.barcode !== undefined) data.barcode = input.barcode;
  if (input.ubicacion !== undefined) data.ubicacion = input.ubicacion;
  if (input.description !== undefined) data.description = input.description;
  if (input.vehicleBrand !== undefined) data.vehicleBrand = input.vehicleBrand;
  if (input.sparePartBrand !== undefined) {
    data.sparePartBrand = input.sparePartBrand;
  }
  if (input.currency !== undefined) data.currency = input.currency;
  if (input.minStock !== undefined) data.minStock = input.minStock;
  if (input.category !== undefined) data.category = input.category;
  if (input.stock !== undefined) data.stock = input.stock;
  if (input.precio_compra !== undefined) {
    data.precio_compra = new Prisma.Decimal(input.precio_compra);
  }
  if (input.precio_venta !== undefined) {
    data.precio_venta = new Prisma.Decimal(input.precio_venta);
  }
  if (input.supplierId !== undefined) {
    data.supplierId = input.supplierId;
  }

  await productRepository.updateProduct(id, data);
  return getProductByIdFull(id);
}

export async function removeProduct(id: string): Promise<void> {
  const existing = await productRepository.findProductByIdFull(id);
  if (!existing) {
    throw new AppError("Producto no encontrado", 404);
  }

  const saleCount = await productRepository.countSalesForProduct(id);
  if (saleCount > 0) {
    throw new AppError(
      saleCount === 1
        ? "No se puede eliminar: existe 1 venta registrada con este producto. El historial debe conservarse."
        : `No se puede eliminar: hay ${saleCount} ventas registradas con este producto. El historial debe conservarse.`,
      409
    );
  }

  try {
    await productRepository.deleteProduct(id);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2003"
    ) {
      throw new AppError(
        "No se puede eliminar: el producto está referenciado en otras operaciones (ventas).",
        409
      );
    }
    throw error;
  }
}

export async function searchProductsForSales(query: string) {
    const cleanQuery = query.trim();
    
    if (cleanQuery.length < 2) {
      return [];
    }

   return await productRepository.searchAvailableForSales(cleanQuery);

  }