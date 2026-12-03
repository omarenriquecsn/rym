import type { CurrencyCode, StockUrgency } from './common';

/**
 * Relación de compatibilidad para repuestos por vehículo.
 */
export interface VehicleCompatibility {
  year: number;
  make: string;
  model: string;
  engine?: string;
}

/**
 * Historial de precios para análisis de margen.
 */
export interface PriceHistoryEntry {
  price: number;
  currency: CurrencyCode;
  effectiveAt: string;
}

/**
 * Representa un producto / repuesto del inventario.
 */
export interface Product {
  id: string;
  sku: string;
  barcode?: string;
  /** Pasillo, estante o zona en el almacén. */
  ubicacion?: string;
  name: string;
  description?: string;
  category: string;
  providerId: string;
  sparePartBrand: string;
  vehicleBrand: string;
  cost: number;
  price: number;
  currency: CurrencyCode;
  stock: number;
  minStock: number;
  stockUrgency: StockUrgency;
  imageUrl?: string;
  compatibility: VehicleCompatibility[];
  priceHistory: PriceHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}
