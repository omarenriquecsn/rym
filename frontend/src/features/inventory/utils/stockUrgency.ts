import type { StockUrgency } from '../../../types';

/**
 * Calcula el semáforo de inventario a partir de stock y mínimo definido.
 *
 * @param stock - Existencias actuales.
 * @param minStock - Umbral mínimo deseado.
 */
export function computeStockUrgency(stock: number, minStock: number): StockUrgency {
  if (stock <= 0) {
    return 'out';
  }
  if (stock < minStock) {
    return 'critical';
  }
  return 'sufficient';
}
