/**
 * Resultado de validar stock antes de registrar una línea de venta.
 */
export type SaleStockCheckResult =
  | { ok: true }
  | {
      ok: false;
      code: 'insufficient_stock';
      /** Mensaje listo para mostrar al usuario (p. ej. producto insuficiente). */
      message: string;
      productId: string;
      requestedQuantity: number;
      availableStock: number;
    };
