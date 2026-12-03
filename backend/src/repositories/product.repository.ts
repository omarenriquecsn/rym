// import { Prisma } from "@prisma/client";
// import { prisma } from "../config/database";
// import type { ListProductsQuery } from "../interfaces/filter.interface";

// function buildWhere(
//   filter: Pick<
//     ListProductsQuery,
//     "search" | "category" | "stockMin" | "stockMax"
//   >
// ): Prisma.ProductWhereInput {
//   const parts: Prisma.ProductWhereInput[] = [];

//   const search = filter.search?.trim();
//   if (search) {
//     parts.push({
//       OR: [
//         { name: { contains: search, mode: "insensitive" } },
//         { sku: { contains: search, mode: "insensitive" } },
//         { barcode: { equals: search, mode: "insensitive" } },
//         { barcode: { contains: search, mode: "insensitive" } },
//         { ubicacion: { contains: search, mode: "insensitive" } },
//       ],
//     });
//   }

//   const category = filter.category?.trim();
//   if (category) {
//     parts.push({
//       category: { equals: category, mode: "insensitive" },
//     });
//   }

//   if (filter.stockMin !== undefined) {
//     parts.push({ stock: { gte: filter.stockMin } });
//   }
//   if (filter.stockMax !== undefined) {
//     parts.push({ stock: { lte: filter.stockMax } });
//   }

//   if (parts.length === 0) return {};
//   return { AND: parts };
// }

// export async function findManyProductsPublic(query: ListProductsQuery) {
//   const page = Math.max(1, query.page ?? 1);
//   const pageSize = Math.min(5000, Math.max(1, query.pageSize ?? 5000));
//   const skip = (page - 1) * pageSize;

//   const where = buildWhere(query);

//   return prisma.product.findMany({
//     where,
//     select: {
//       id: true,
//       name: true,
//       sku: true,
//       imageUrl: true,
//       barcode: true,
//       ubicacion: true,
//       description: true,
//       vehicleBrand: true,
//       sparePartBrand: true,
//       currency: true,
//       minStock: true,
//       category: true,
//       stock: true,
//       precio_venta: true,
//     } as Prisma.ProductSelect,
//     orderBy: { name: "asc" },
//     skip,
//     take: pageSize,
//   });
// }

// export async function findManyProductsFull(query: ListProductsQuery) {
//   const page = Math.max(1, query.page ?? 1);
//   const pageSize = Math.min(5000, Math.max(1, query.pageSize ?? 5000));
//   const skip = (page - 1) * pageSize;

//   const where = buildWhere(query);

//   return prisma.product.findMany({
//     where,
//     orderBy: { name: "asc" },
//     skip,
//     take: pageSize,
//   });
// }

// export async function findProductByIdFull(id: string) {
//   return prisma.product.findUnique({ where: { id } });
// }

// export async function findProductByBarcodeFull(barcode: string) {
//   const code = barcode.trim();
//   if (code.length === 0) {
//     return null;
//   }
//   return prisma.product.findFirst({
//     where: { barcode: { equals: code, mode: "insensitive" } },
//   });
// }

// export async function createProduct(data: Prisma.ProductUncheckedCreateInput) {
//   return prisma.product.create({ data });
// }

// export async function updateProduct(
//   id: string,
//   data: Prisma.ProductUncheckedUpdateInput
// ): Promise<void> {
//   await prisma.product.update({ where: { id }, data });
// }

// export async function countSalesForProduct(productId: string): Promise<number> {
//   return prisma.sale.count({ where: { productId } });
// }

// export async function deleteProduct(id: string): Promise<void> {
//   await prisma.product.delete({ where: { id } });
// }
import { Prisma } from "@prisma/client";
import { prisma } from "../config/database";
import type { ListProductsQuery } from "../interfaces/filter.interface";

function buildWhere(
  filter: Pick<
    ListProductsQuery,
    "search" | "category" | "stockMin" | "stockMax"
  >,
): Prisma.ProductWhereInput {
  const parts: Prisma.ProductWhereInput[] = [];

  const search = filter.search?.trim();
  if (search) {
    parts.push({
      OR: [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
        { barcode: { contains: search, mode: "insensitive" } },
        { ubicacion: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  const category = filter.category?.trim();
  if (category) {
    parts.push({
      category: { equals: category, mode: "insensitive" },
    });
  }

  // Forzamos el casteo numérico defensivo por si vienen como string de la query
  if (
    filter.stockMin !== undefined &&
    filter.stockMin !== null &&
    (typeof filter.stockMin !== "string" ||
      (filter.stockMin as string).trim() !== "")
  ) {
    const min = Number(filter.stockMin);
    if (!Number.isNaN(min)) {
      parts.push({ stock: { gte: min } });
    }
  }

  if (
    filter.stockMax !== undefined &&
    filter.stockMax !== null &&
    (typeof filter.stockMax !== "string" ||
      (filter.stockMax as string).trim() !== "")
  ) {
    const max = Number(filter.stockMax);
    if (!Number.isNaN(max)) {
      parts.push({ stock: { lte: max } });
    }
  }

  if (parts.length === 0) return {};
  return { AND: parts };
}

export async function findManyProductsPublic(query: ListProductsQuery) {
  // Conversión explícita y segura para evitar NaN en Prisma
  const rawPage = query.page ? Number(query.page) : 1;
  const page = Math.max(1, Number.isNaN(rawPage) ? 1 : rawPage);

  const rawPageSize = query.pageSize ? Number(query.pageSize) : 5000;
  const pageSize = Math.min(
    5000,
    Math.max(1, Number.isNaN(rawPageSize) ? 5000 : rawPageSize),
  );

  const skip = (page - 1) * pageSize;
  const where = buildWhere(query);

  const [items, total] = await prisma.$transaction([
  prisma.product.findMany({
    where,
    select: {
      id: true,
      name: true,
      sku: true,
      imageUrl: true,
      barcode: true,
      ubicacion: true,
      description: true,
      vehicleBrand: true,
      sparePartBrand: true,
      currency: true,
      minStock: true,
      category: true,
      stock: true,
      precio_venta: true,
    } as Prisma.ProductSelect,
    orderBy: { name: "asc" },
    skip,
    take: pageSize,
  }),
  prisma.product.count({ where }),
]);
    return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize), // Arredonda hacia arriba para calcular las páginas totales
  };
}

// /backend/src/repositories/product.repository.ts

export async function findManyProductsFull(query: ListProductsQuery) {
  const rawPage = query.page ? Number(query.page) : 1;
  const page = Math.max(1, Number.isNaN(rawPage) ? 1 : rawPage);

  const rawPageSize = query.pageSize ? Number(query.pageSize) : 50;
  const pageSize = Math.min(
    5000,
    Math.max(1, Number.isNaN(rawPageSize) ? 50 : rawPageSize),
  );

  const skip = (page - 1) * pageSize;

  // 👈 AQUÍ ES DONDE SE EJECUTA LA FUNCIÓN QUE ACABAMOS DE AGREGAR ARRIBA
  const where = buildWhere(query);

  const [items, total, normalStockResult] = await prisma.$transaction([
    prisma.product.findMany({
      where, // 👈 Prisma recibe el objeto armado y filtra en Postgres
      orderBy: { name: "asc" },
      skip,
      take: pageSize,
    }),
    prisma.product.count({ where }),
    prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*)::int as count 
      FROM "Product" 
      WHERE "stock" >= "minStock"
    `,
  ]);

  const normalStockCount = normalStockResult[0]?.count || 0;

  return {
    items,
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
    normalStockCount,
  };
}

export async function findProductByIdFull(id: string) {
  return prisma.product.findUnique({ where: { id } });
}

export async function findProductByBarcodeFull(barcode: string) {
  const code = barcode.trim();
  if (code.length === 0) {
    return null;
  }
  return prisma.product.findFirst({
    where: { barcode: { equals: code, mode: "insensitive" } },
  });
}

export async function createProduct(data: Prisma.ProductUncheckedCreateInput) {
  return prisma.product.create({ data });
}

export async function updateProduct(
  id: string,
  data: Prisma.ProductUncheckedUpdateInput,
): Promise<void> {
  await prisma.product.update({ where: { id }, data });
}

export async function countSalesForProduct(productId: string): Promise<number> {
  return prisma.sale.count({ where: { productId } });
}

export async function deleteProduct(id: string): Promise<void> {
  await prisma.product.delete({ where: { id } });
}

export async function searchAvailableForSales(searchTerm: string) {

// En tu backend (Express + TypeScript)
const cleanSearch = searchTerm.trim();

// Si la búsqueda está vacía, devolvemos los 10 primeros por defecto
if (!cleanSearch) {
  return await prisma.product.findMany({
    where: { stock: { gt: 0 } },
    select: {
      id: true,
      name: true,
      sku: true, 
      stock: true,
      precio_venta: true, 
      vehicleBrand: true,
      sparePartBrand: true,
    },
    orderBy: { name: 'asc' },
    take: 10,
  });
}

// Si hay texto, ejecutamos el superfiltro OR
return await prisma.product.findMany({
  where: {
    stock: {
      gt: 0, // Filtro global indispensable para ventas
    },
    OR: [
      // 1. Buscar por Nombre (Insensible a mayúsculas/minúsculas)
      { name: { contains: cleanSearch, mode: 'insensitive' } },
      
      // 2. Buscar por SKU (Validando que no sea null antes de aplicar contains)
      {
        sku: {
          not: null,
          contains: cleanSearch,
          mode: 'insensitive',
        },
      },
      
      // 3. Buscar por ID / UUID (Al ser String en tu esquema, soporta contains)
      { id: { contains: cleanSearch, mode: 'insensitive' } },
    ],
  },
  select: {
    id: true,
    name: true,
    sku: true, 
    stock: true,
    precio_venta: true, 
    precio_compra:true,
    vehicleBrand: true,
    sparePartBrand: true,
  },
  orderBy: {
    name: 'asc',
  },
  take: 10, 
});
}
