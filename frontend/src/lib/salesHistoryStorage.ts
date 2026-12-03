import type { CurrencyCode } from '../types';

/** Evento tras registrar una venta para refrescar dashboard y reportes. */
export const SALES_HISTORY_UPDATED_EVENT = 'inventario_rym:sales-history-updated';

/**
 * Línea persistida de una venta con cálculo de margen por ítem.
 */
export interface SaleHistoryLine {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  lineRevenue: number;
  lineProfit: number;
}

/**
 * Registro de venta cerrada en caja (una transacción con varias líneas).
 */
export interface SavedSaleRecord {
  id: string;
  soldAt: string;
  currency: CurrencyCode;
  lines: SaleHistoryLine[];
  totalRevenue: number;
  totalProfit: number;
}
