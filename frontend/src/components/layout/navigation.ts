import type { LucideIcon } from 'lucide-react';
import { Building2, LayoutDashboard, Package, ShoppingCart, Truck, Users } from 'lucide-react';

/**
 * Definición de un destino principal de la navegación interna.
 */
export interface AppNavItem {
  /** Ruta absoluta interna. */
  to: string;
  /** Texto visible para el usuario. */
  label: string;
  /** Icono de Lucide asociado al destino. */
  icon: LucideIcon;
}

/**
 * Rutas principales del layout autenticado (sidebar / bottom bar).
 */
export const APP_NAV_ITEMS: AppNavItem[] = [
  { to: '/dashboard', label: 'Tablero', icon: LayoutDashboard },
  { to: '/inventory', label: 'Inventario', icon: Package },
  { to: '/purchases', label: 'Compras', icon: Truck },
  { to: '/sales', label: 'Ventas', icon: ShoppingCart },
  { to: '/clients', label: 'Clientes', icon: Users },
  { to: '/suppliers', label: 'Proveedores', icon: Building2 },
];
