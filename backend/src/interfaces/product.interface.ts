/**
 * Vista pública: nunca incluir precio_compra.
 * Usar solo en /products/public o respuestas sin autenticación.
 */
export interface PublicProductView {
  id: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  barcode: string | null;
  ubicacion: string | null;
  description: string | null;
  vehicleBrand: string | null;
  sparePartBrand: string | null;
  currency: string;
  minStock: number;
  category: string | null;
  stock: number;
  precio_venta: string;
}

/**
 * Vista completa para usuarios autenticados (incluye costo).
 */
export interface ProductFullView {
  id: string;
  name: string;
  sku: string | null;
  imageUrl: string | null;
  barcode: string | null;
  ubicacion: string | null;
  description: string | null;
  vehicleBrand: string | null;
  sparePartBrand: string | null;
  currency: string;
  minStock: number;
  category: string | null;
  stock: number;
  precio_compra: string;
  precio_venta: string;
  supplierId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductInput {
  name: string;
  sku?: string | null;
  imageUrl?: string | null;
  barcode?: string | null;
  ubicacion?: string | null;
  description?: string | null;
  vehicleBrand?: string | null;
  sparePartBrand?: string | null;
  currency?: string;
  minStock?: number;
  category?: string | null;
  stock?: number;
  precio_compra: string;
  precio_venta: string;
  supplierId?: string | null;
}

export interface UpdateProductInput {
  name?: string;
  sku?: string | null;
  imageUrl?: string | null;
  barcode?: string | null;
  ubicacion?: string | null;
  description?: string | null;
  vehicleBrand?: string | null;
  sparePartBrand?: string | null;
  currency?: string;
  minStock?: number;
  category?: string | null;
  stock?: number;
  precio_compra?: string;
  precio_venta?: string;
  supplierId?: string | null;
}

export interface PaginatedResponse {
  items: ProductFullView[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  normalStockCount: number;
}

export interface PaginatedResponsePublic {
  items: PublicProductView[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}