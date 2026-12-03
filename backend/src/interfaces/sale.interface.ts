export interface CreateSaleInput {
  productId: string;
  quantity: number;
  clientId?: string | null;
  /** Precio unitario acordado en caja; si no se envía, se usa el precio de venta del producto. */
  precioUnitario?: string;
}

export interface SaleDetailView {
  id: string;
  productId: string;
  clientId: string | null;
  quantity: number;
  precioUnitario: string;
  precioCompraUnit: string;
  total: string;
  gananciaNeta: string;
  createdAt: string;
}

/** Fila de listado de ventas (reportes / dashboard). */
export interface SaleListRowView {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  currency: string;
  clientId: string | null;
  quantity: number;
  precioUnitario: string;
  precioCompraUnit: string;
  total: string;
  gananciaNeta: string;
  createdAt: string;
}
