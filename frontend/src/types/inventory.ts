/**
 * Filtros avanzados del módulo de inventario (marca auto, marca repuesto, proveedor).
 */
export interface InventoryAdvancedFilters {
  vehicleBrand: string;
  sparePartBrand: string;
  providerId: string;
}

/**
 * Severidad de alerta de stock para el tablero.
 */
export type StockAlertSeverity = 'out_of_stock' | 'below_minimum';

/**
 * Alerta de inventario mostrada en dashboard u otros módulos.
 */
export interface StockAlert {
  productId: string;
  sku: string;
  name: string;
  stock: number;
  minStock: number;
  severity: StockAlertSeverity;
}
