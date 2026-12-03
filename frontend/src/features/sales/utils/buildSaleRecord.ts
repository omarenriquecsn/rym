import type { CurrencyCode, Product } from '../../../types';
import type { SavedSaleRecord, SaleHistoryLine } from '../../../lib/salesHistoryStorage';
import type { SaleCartLine } from '../types/saleCart';
import { saleLineSubtotal } from '../types/saleCart';

/**
 * Construye el registro persistible de una venta con ingresos y ganancia por línea.
 *
 * @param lines - Líneas del carrito al momento de cobrar.
 * @param products - Inventario actual (para costo y datos de catálogo).
 * @param currency - Moneda mostrada en la venta.
 */
export function buildSaleRecordFromCart(
  lines: readonly SaleCartLine[],
  products: readonly Product[],
  currency: CurrencyCode,
): SavedSaleRecord {
  const saleLines: SaleHistoryLine[] = lines.map((line) => {
    const product = products.find((p) => p.id === line.productId);
    if (!product) {
      const revenue = saleLineSubtotal(line);
      return {
        productId: line.productId,
        sku: '—',
        name: 'Desconocido',
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        unitCost: 0,
        lineRevenue: revenue,
        lineProfit: revenue,
      };
    }
    const lineRevenue = saleLineSubtotal(line);
    const lineProfit = (line.unitPrice - product.cost) * line.quantity;
    return {
      productId: line.productId,
      sku: product.sku,
      name: product.name,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      unitCost: product.cost,
      lineRevenue,
      lineProfit,
    };
  });
  const totalRevenue = saleLines.reduce((s, l) => s + l.lineRevenue, 0);
  const totalProfit = saleLines.reduce((s, l) => s + l.lineProfit, 0);
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `sale-${Date.now()}`;
  return {
    id,
    soldAt: new Date().toISOString(),
    currency,
    lines: saleLines,
    totalRevenue,
    totalProfit,
  };
}
