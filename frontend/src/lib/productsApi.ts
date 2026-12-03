// import { http } from './http';
// import type { ApiProductFullRow, ApiProductPublicRow } from './mapApiProduct';

// type ApiListResponse<T> = { success: boolean; data: T };

// const FULL_LIST_PARAMS = { page: 1, pageSize: 500 };

// export async function fetchProductsFull(): Promise<ApiProductFullRow[]> {
//   const { data } = await http.get<ApiListResponse<ApiProductFullRow[]>>('/products', {
//     params: FULL_LIST_PARAMS,
//   });
//   return data.data;
// }

// export async function fetchProductByBarcode(code: string): Promise<ApiProductFullRow> {
//   const trimmed = code.trim();
//   const { data } = await http.get<ApiListResponse<ApiProductFullRow>>('/products/by-barcode', {
//     params: { code: trimmed },
//   });
//   return data.data;
// }

// export async function fetchProductsPublic(): Promise<ApiProductPublicRow[]> {
//   const { data } = await http.get<ApiListResponse<ApiProductPublicRow[]>>('/products/public');
//   return data.data;
// }

// export async function postProduct(body: Record<string, unknown>): Promise<ApiProductFullRow> {
//   const { data } = await http.post<ApiListResponse<ApiProductFullRow>>('/products', body);
//   return data.data;
// }

// export async function patchProduct(
//   id: string,
//   body: Record<string, unknown>,
// ): Promise<ApiProductFullRow> {
//   const { data } = await http.patch<ApiListResponse<ApiProductFullRow>>(`/products/${id}`, body);
//   return data.data;
// }

// export async function deleteProduct(id: string): Promise<void> {
//   await http.delete(`/products/${id}`);
// }
// /frontend/src/api/products.ts
import { http } from "./http";
import type { ApiProductFullRow, ApiProductPublicRow } from "./mapApiProduct";

type ApiListResponse<T> = { success: boolean; data: T };

export type PaginatedResponsePublic<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}


// Definimos la nueva estructura paginada que viene del backend
export type PaginatedResponse<T> = {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  normalStockCount: number;
};

export interface SaleProductResult {
  id: string;
  name: string;
  sku: string | null; // 👈 Sincronizado con tu Prisma Schema
  stock: number;
  precio_venta: string | number; // 👈 Sincronizado con tu Prisma Schema
  vehicleBrand: string | null;
  sparePartBrand: string | null;
}

// Ahora permitimos pasar la página y el tamaño de manera dinámica
export async function fetchProductsFull(
  page = 1,
  pageSize = 50,
  search = "",
): Promise<PaginatedResponse<ApiProductFullRow>> {
  const { data } = await http.get<
    ApiListResponse<PaginatedResponse<ApiProductFullRow>>
  >("/products", {
    params: { page, pageSize, search },
  });
  return data.data; // Esto ahora contiene { items, total, page, ... }
}

export async function fetchProductByBarcode(
  code: string,
): Promise<ApiProductFullRow> {
  const trimmed = code.trim();
  const { data } = await http.get<ApiListResponse<ApiProductFullRow>>(
    "/products/by-barcode",
    {
      params: { code: trimmed },
    },
  );
  return data.data;
}

// También actualizamos la pública por si decides paginar el catálogo de clientes en el futuro
export async function fetchProductsPublic(
  page = 1,
  pageSize = 48,
  search?:string
): Promise<PaginatedResponsePublic<ApiProductPublicRow>> {
  const { data } = await http.get<ApiListResponse<PaginatedResponsePublic<ApiProductPublicRow>>>("/products/public", {
    params: { page, pageSize, search },
  });
  return data.data;
}

export async function postProduct(
  body: Record<string, unknown>,
): Promise<ApiProductFullRow> {
  const { data } = await http.post<ApiListResponse<ApiProductFullRow>>(
    "/products",
    body,
  );
  return data.data;
}

export async function patchProduct(
  id: string,
  body: Record<string, unknown>,
): Promise<ApiProductFullRow> {
  const { data } = await http.patch<ApiListResponse<ApiProductFullRow>>(
    `/products/${id}`,
    body,
  );
  return data.data;
}

export async function deleteProduct(id: string): Promise<void> {
  await http.delete(`/products/${id}`);
}

export async function SearchSales(
  searchTerm: string,
): Promise<ApiProductFullRow[]> {
  const { data } = await http.get<ApiProductFullRow[]>(`/products/search-sales`, { 
    // 👆 ASEGÚRATE de poner aquí el prefijo real de tu router (ej: /api/products/search-sales o /products/search-sales)
    params: { q: searchTerm } // 👈 Cambiamos 'searchTerm' por 'q' para que coincida con el backend
  });
  return data;
}
