import type { Product, StockAlert } from '../types';

/**
 * Genera alertas para productos agotados o por debajo del stock mínimo.
 *
 * @param products - Colección proveniente del inventario o API.
 */
export function collectStockAlerts(products: readonly Product[]): StockAlert[] {
  const alerts: StockAlert[] = [];
  for (const product of products) {
    if (product.stock <= 0) {
      alerts.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        stock: product.stock,
        minStock: product.minStock,
        severity: 'out_of_stock',
      });
      continue;
    }
    if (product.stock < product.minStock) {
      alerts.push({
        productId: product.id,
        sku: product.sku,
        name: product.name,
        stock: product.stock,
        minStock: product.minStock,
        severity: 'below_minimum',
      });
    }
  }
  return alerts;
}
