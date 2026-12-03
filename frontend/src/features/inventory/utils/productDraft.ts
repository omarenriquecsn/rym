import type { CurrencyCode, Product } from '../../../types';
import { computeStockUrgency } from './stockUrgency';

/**
 * Campos editables del formulario de inventario (sin `id` ni timestamps).
 */
export interface ProductDraft {
  sku: string;
  barcode: string;
  ubicacion: string;
  imageUrl: string;
  name: string;
  description: string;
  category: string;
  providerId: string;
  sparePartBrand: string;
  vehicleBrand: string;
  cost: number;
  price: number;
  currency: CurrencyCode;
  stock: number;
  minStock: number;
}

/**
 * Estado inicial del formulario para un repuesto nuevo.
 */
export function emptyProductDraft(): ProductDraft {
  return {
    sku: '',
    barcode: '',
    ubicacion: '',
    imageUrl: '',
    name: '',
    description: '',
    category: '',
    providerId: '',
    sparePartBrand: '',
    vehicleBrand: '',
    cost: 0,
    price: 0,
    currency: 'USD',
    stock: 0,
    minStock: 1,
  };
}

/**
 * Convierte un producto persistido a borrador de edición.
 */
/**
 * Borrador para alta nueva copiando un producto existente.
 * Vacía SKU y código de barras (deben ser únicos) y pone stock en 0.
 */
export function duplicateProductToDraft(source: Product): ProductDraft {
  const base = productToDraft(source);
  return {
    ...base,
    sku: '',
    barcode: '',
    stock: 0,
  };
}

export function productToDraft(product: Product): ProductDraft {
  return {
    sku: product.sku,
    barcode: product.barcode ?? '',
    ubicacion: product.ubicacion ?? '',
    imageUrl: product.imageUrl ?? '',
    name: product.name,
    description: product.description ?? '',
    category: product.category,
    providerId: product.providerId,
    sparePartBrand: product.sparePartBrand,
    vehicleBrand: product.vehicleBrand,
    cost: product.cost,
    price: product.price,
    currency: product.currency,
    stock: product.stock,
    minStock: product.minStock,
  };
}

/**
 * Valida el borrador antes de guardar; devuelve mensaje de error o `null` si es válido.
 *
 * @param draft - Valores del formulario.
 * @param products - Lista actual (para validar SKU duplicado).
 * @param editingId - `id` del producto en edición, o `null` si es alta nueva.
 */
export function validateProductDraft(
  draft: ProductDraft,
  products: readonly Product[],
  editingId: string | null,
): string | null {
  if (draft.sku.trim().length === 0) {
    return 'El SKU es obligatorio.';
  }
  if (draft.name.trim().length === 0) {
    return 'El nombre es obligatorio.';
  }
  if (draft.category.trim().length === 0) {
    return 'La categoría es obligatoria.';
  }
  if (draft.sparePartBrand.trim().length === 0 || draft.vehicleBrand.trim().length === 0) {
    return 'Marca de repuesto y marca de vehículo son obligatorias.';
  }
  if (draft.cost < 0 || draft.price < 0 || draft.stock < 0 || draft.minStock < 0) {
    return 'Costos, precios y stocks no pueden ser negativos.';
  }
  const skuNorm = draft.sku.trim().toLowerCase();
  const duplicate = products.some(
    (p) =>
      p.id !== editingId && p.sku.trim().toLowerCase() === skuNorm,
  );
  if (duplicate) {
    return 'Ya existe un repuesto con ese SKU.';
  }
  return null;
}

/**
 * Crea un `Product` nuevo a partir del borrador y un `id` generado.
 */
export function createProductFromDraft(draft: ProductDraft, id: string): Product {
  const now = new Date().toISOString();
  const stockUrgency = computeStockUrgency(draft.stock, draft.minStock);
  const barcode = draft.barcode.trim();
  const ubicacion = draft.ubicacion.trim();
  const imageUrl = draft.imageUrl.trim();
  const description = draft.description.trim();
  return {
    id,
    sku: draft.sku.trim(),
    barcode: barcode.length > 0 ? barcode : undefined,
    ubicacion: ubicacion.length > 0 ? ubicacion : undefined,
    imageUrl: imageUrl.length > 0 ? imageUrl : undefined,
    name: draft.name.trim(),
    description: description.length > 0 ? description : undefined,
    category: draft.category.trim(),
    providerId: draft.providerId.trim(),
    sparePartBrand: draft.sparePartBrand.trim(),
    vehicleBrand: draft.vehicleBrand.trim(),
    cost: draft.cost,
    price: draft.price,
    currency: draft.currency,
    stock: draft.stock,
    minStock: draft.minStock,
    stockUrgency,
    compatibility: [],
    priceHistory: [{ price: draft.price, currency: draft.currency, effectiveAt: now }],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Fusiona un borrador sobre un producto existente conservando `id` e historial donde aplica.
 */
export function mergeDraftIntoProduct(existing: Product, draft: ProductDraft): Product {
  const now = new Date().toISOString();
  const stockUrgency = computeStockUrgency(draft.stock, draft.minStock);
  const barcode = draft.barcode.trim();
  const ubicacion = draft.ubicacion.trim();
  const imageUrl = draft.imageUrl.trim();
  const description = draft.description.trim();
  const priceChanged =
    existing.price !== draft.price || existing.currency !== draft.currency;
  const priceHistory = priceChanged
    ? [
        ...existing.priceHistory,
        { price: draft.price, currency: draft.currency, effectiveAt: now },
      ]
    : existing.priceHistory;
  return {
    ...existing,
    sku: draft.sku.trim(),
    barcode: barcode.length > 0 ? barcode : undefined,
    ubicacion: ubicacion.length > 0 ? ubicacion : undefined,
    imageUrl: imageUrl.length > 0 ? imageUrl : undefined,
    name: draft.name.trim(),
    description: description.length > 0 ? description : undefined,
    category: draft.category.trim(),
    providerId: draft.providerId.trim(),
    sparePartBrand: draft.sparePartBrand.trim(),
    vehicleBrand: draft.vehicleBrand.trim(),
    cost: draft.cost,
    price: draft.price,
    currency: draft.currency,
    stock: draft.stock,
    minStock: draft.minStock,
    stockUrgency,
    priceHistory,
    updatedAt: now,
  };
}
