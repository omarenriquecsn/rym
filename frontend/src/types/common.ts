/**
 * Moneda soportada por la aplicación.
 */
export type CurrencyCode = 'VES' | 'USD';

/**
 * Estado general de una venta.
 */
export type SaleStatus = 'draft' | 'completed' | 'cancelled';

/**
 * Estado de urgencia del inventario para semáforo visual.
 */
export type StockUrgency = 'out' | 'critical' | 'sufficient';
