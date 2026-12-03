import type { Product } from '../../../types';
import { computeStockUrgency } from '../../inventory/utils/stockUrgency';

/**
 * Descuenta stock por cada línea vendida y recalcula `stockUrgency` y `updatedAt`.
 *
 * @param products - Inventario antes de la venta.
 * @param lines - Líneas con `productId` y `quantity`.
 */
export function applySaleToProducts(
  products: readonly Product[],
  lines: readonly { productId: string; quantity: number }[],
): Product[] {
  const qtyByProduct = new Map<string, number>();
  for (const line of lines) {
    const prev = qtyByProduct.get(line.productId) ?? 0;
    qtyByProduct.set(line.productId, prev + line.quantity);
  }
  const now = new Date().toISOString();
  return products.map((product) => {
    const sold = qtyByProduct.get(product.id);
    if (!sold) {
      return product;
    }
    const nextStock = Math.max(0, product.stock - sold);
    return {
      ...product,
      stock: nextStock,
      stockUrgency: computeStockUrgency(nextStock, product.minStock),
      updatedAt: now,
    };
  });
}
