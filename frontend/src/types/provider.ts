/**
 * Proveedor de repuestos para compras y reposición.
 */
export interface Provider {
  id: string;
  legalName: string;
  contactName?: string;
  phone?: string;
  email?: string;
  country?: string;
  city?: string;
  address?: string;
  paymentTerms?: string;
  createdAt: string;
  updatedAt: string;
}
