import type { CurrencyCode, Product } from '../types';
import { computeStockUrgency } from '../features/inventory/utils/stockUrgency';

/** Respuesta típica de `GET /products` (vista completa). */
export interface ApiProductFullRow {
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

/** Respuesta de `GET /products/public`. */
export interface ApiProductPublicRow {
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

export function moneyToNumber(value: string): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

function asCurrency(code: string): CurrencyCode {
  return code === 'VES' ? 'VES' : 'USD';
}

/**
 * Convierte fila API autenticada al modelo de dominio del frontend.
 */
export function mapApiProductFull(row: ApiProductFullRow): Product {
  const now = new Date().toISOString();
  const stock = row.stock;
  const minStock = row.minStock;
  const stockUrgency = computeStockUrgency(stock, minStock);
  const price = moneyToNumber(row.precio_venta);
  const cost = moneyToNumber(row.precio_compra);
  const currency = asCurrency(row.currency);
  const sku = row.sku?.trim() || row.id.slice(0, 8);
  return {
    id: row.id,
    sku,
    barcode: row.barcode?.trim() ? row.barcode.trim() : undefined,
    ubicacion: row.ubicacion?.trim() ? row.ubicacion.trim() : undefined,
    name: row.name,
    description: row.description?.trim() ? row.description.trim() : undefined,
    category: row.category?.trim() ? row.category.trim() : 'Sin categoría',
    providerId: row.supplierId?.trim() ? row.supplierId.trim() : '',
    sparePartBrand: row.sparePartBrand?.trim() ? row.sparePartBrand.trim() : '—',
    vehicleBrand: row.vehicleBrand?.trim() ? row.vehicleBrand.trim() : '—',
    cost,
    price,
    currency,
    stock,
    minStock,
    stockUrgency,
    imageUrl: row.imageUrl?.trim() ? row.imageUrl.trim() : undefined,
    compatibility: [],
    priceHistory: [{ price, currency, effectiveAt: row.updatedAt ?? now }],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Catálogo público: sin costo; precio y metadatos mínimos para UI.
 */
export function mapApiProductPublic(row: ApiProductPublicRow): Product {
  const price = moneyToNumber(row.precio_venta);
  const currency = asCurrency(row.currency);
  const sku = row.sku?.trim() || row.id.slice(0, 8);
  return {
    id: row.id,
    sku,
    barcode: row.barcode?.trim() ? row.barcode.trim() : undefined,
    ubicacion: row.ubicacion?.trim() ? row.ubicacion.trim() : undefined,
    name: row.name,
    description: row.description?.trim() ? row.description.trim() : undefined,
    category: row.category?.trim() ? row.category.trim() : 'Sin categoría',
    providerId: '',
    sparePartBrand: row.sparePartBrand?.trim() ? row.sparePartBrand.trim() : '—',
    vehicleBrand: row.vehicleBrand?.trim() ? row.vehicleBrand.trim() : '—',
    cost: 0,
    price,
    currency,
    stock: row.stock,
    minStock: row.minStock,
    stockUrgency: computeStockUrgency(row.stock, row.minStock),
    imageUrl: row.imageUrl?.trim() ? row.imageUrl.trim() : undefined,
    compatibility: [],
    priceHistory: [],
    createdAt: '',
    updatedAt: '',
  };
}

export function formatMoneyForApi(value: number): string {
  if (!Number.isFinite(value) || value < 0) {
    return '0';
  }
  return value.toFixed(4).replace(/\.?0+$/, '') || '0';
}

/**
 * Cuerpo `POST /products` desde un `Product` de dominio (p. ej. alta desde formulario).
 */
export function productToCreateApiBody(product: Product): Record<string, unknown> {
  const supplierId = product.providerId.trim();
  return {
    name: product.name.trim(),
    sku: product.sku.trim().length > 0 ? product.sku.trim() : null,
    imageUrl: product.imageUrl?.trim() ? product.imageUrl.trim() : null,
    barcode: product.barcode?.trim() ? product.barcode.trim() : null,
    ubicacion: product.ubicacion?.trim() ? product.ubicacion.trim() : null,
    description: product.description?.trim() ? product.description.trim() : null,
    vehicleBrand: product.vehicleBrand.trim().length > 0 ? product.vehicleBrand.trim() : null,
    sparePartBrand: product.sparePartBrand.trim().length > 0 ? product.sparePartBrand.trim() : null,
    currency: product.currency,
    minStock: product.minStock,
    category: product.category.trim().length > 0 ? product.category.trim() : null,
    stock: product.stock,
    precio_compra: formatMoneyForApi(product.cost),
    precio_venta: formatMoneyForApi(product.price),
    supplierId: supplierId.length > 0 ? supplierId : null,
  };
}

/**
 * Cuerpo `PATCH /products/:id` con campos presentes en el producto fusionado.
 */
export function productToPatchApiBody(product: Product): Record<string, unknown> {
  return productToCreateApiBody(product);
}
