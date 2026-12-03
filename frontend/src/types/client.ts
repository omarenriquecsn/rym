/**
 * Cliente final del negocio (taller, particular, flota).
 */
export interface Client {
  id: string;
  fullName: string;
  documentId?: string;
  phone?: string;
  email?: string;
  address?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}
