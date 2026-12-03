/**
 * Rol de usuario dentro del taller / punto de venta.
 */
export type UserRole = 'admin' | 'seller' | 'warehouse';

/**
 * Usuario autenticado del sistema (operador de caja, bodega o administración).
 */
export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt: string;
}
