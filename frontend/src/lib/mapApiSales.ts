import type { CurrencyCode } from '../types';
import type { SavedSaleRecord } from './salesHistoryStorage';
import type { ApiSaleListRow } from './salesApi';
import { moneyToNumber } from './mapApiProduct';

function asCurrency(code: string): CurrencyCode {
  return code === 'VES' ? 'VES' : 'USD';
}

/**
 * Cada fila del API es una línea de venta; se mapea a un `SavedSaleRecord` de una sola línea
 * para reutilizar `aggregateSales` del dashboard.
 */
export function apiSaleRowsToSavedRecords(rows: readonly ApiSaleListRow[]): SavedSaleRecord[] {
  return rows.map((row) => {
    const unitPrice = moneyToNumber(row.precioUnitario);
    const unitCost = moneyToNumber(row.precioCompraUnit);
    const totalRevenue = moneyToNumber(row.total);
    const totalProfit = moneyToNumber(row.gananciaNeta);
    const currency = asCurrency(row.currency);
    const sku = row.productSku?.trim() || row.productId.slice(0, 8);
    return {
      id: row.id,
      soldAt: row.createdAt,
      currency,
      lines: [
        {
          productId: row.productId,
          sku,
          name: row.productName,
          quantity: row.quantity,
          unitPrice,
          unitCost,
          lineRevenue: totalRevenue,
          lineProfit: totalProfit,
        },
      ],
      totalRevenue,
      totalProfit,
    };
  });
}
