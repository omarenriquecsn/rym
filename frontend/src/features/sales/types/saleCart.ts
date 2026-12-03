/**
 * Línea provisional del carrito de ventas (mostrador).
 */
export interface SaleCartLine {
  /** Identificador estable de fila en UI. */
  lineId: string;
  productId: string;
  quantity: number;
  /** Precio unitario aplicado en la línea (p. ej. precio lista). */
  unitPrice: number;
}

/**
 * Subtotal de una línea (cantidad × precio unitario).
 */
export function saleLineSubtotal(line: SaleCartLine): number {
  return line.quantity * line.unitPrice;
}
