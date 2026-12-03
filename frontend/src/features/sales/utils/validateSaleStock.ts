import type { Product, SaleStockCheckResult } from '../../../types';

/**
 * Valida que el stock disponible cubra la cantidad solicitada antes de agregar a la venta.
 *
 * @param product - Producto o línea mínima con stock actual.
 * @param requestedQuantity - Cantidad deseada en la línea de venta.
 */
export function validateLineAgainstStock(
  product: Pick<Product, 'id' | 'name' | 'stock'>,
  requestedQuantity: number,
): SaleStockCheckResult {
  if (requestedQuantity <= product.stock) {
    return { ok: true };
  }
  return {
    ok: false,
    code: 'insufficient_stock',
    message: 'Producto Insuficiente',
    productId: product.id,
    requestedQuantity,
    availableStock: product.stock,
  };
}

/**
 * Cantidad ya comprometida en el carrito para un mismo producto.
 *
 * @param productId - Identificador del repuesto.
 * @param lines - Líneas actuales del carrito.
 * @param excludeLineId - Línea en edición a excluir del cómputo, si aplica.
 */
export function committedQuantityForProduct(
  productId: string,
  lines: readonly { lineId: string; productId: string; quantity: number }[],
  excludeLineId: string | null,
): number {
  return lines
    .filter(
      (line) =>
        line.productId === productId &&
        (excludeLineId === null || line.lineId !== excludeLineId),
    )
    .reduce((sum, line) => sum + line.quantity, 0);
}

/**
 * Valida stock considerando otras líneas del carrito (mismo SKU varias veces).
 */
export function validateCartLineAddition(
  product: Pick<Product, 'id' | 'name' | 'stock'>,
  quantityToAdd: number,
  lines: readonly { lineId: string; productId: string; quantity: number }[],
  excludeLineId: string | null = null,
): SaleStockCheckResult {
  const committed = committedQuantityForProduct(product.id, lines, excludeLineId);
  const available = Math.max(0, product.stock - committed);
  if (quantityToAdd <= available) {
    return { ok: true };
  }
  return {
    ok: false,
    code: 'insufficient_stock',
    message: 'Producto Insuficiente',
    productId: product.id,
    requestedQuantity: quantityToAdd,
    availableStock: available,
  };
}
