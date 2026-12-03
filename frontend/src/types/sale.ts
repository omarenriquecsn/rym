import type { CurrencyCode, SaleStatus } from './common';

/**
 * Línea individual de una venta de mostrador.
 */
export interface SaleItem {
  id: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
}

/**
 * Resumen de método de pago para una venta.
 */
export interface PaymentBreakdown {
  cash: number;
  transfer: number;
  card: number;
}

/**
 * Encabezado y detalle de una venta.
 */
export interface Sale {
  id: string;
  invoiceNumber: string;
  status: SaleStatus;
  clientId?: string;
  isAnonymousSale: boolean;
  sellerUserId: string;
  items: SaleItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: CurrencyCode;
  payment: PaymentBreakdown;
  deliveryNotePdfUrl?: string;
  createdAt: string;
  updatedAt: string;
}
