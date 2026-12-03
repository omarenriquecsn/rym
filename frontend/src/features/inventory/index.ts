/**
 * Punto de entrada del modulo de Inventario.
 */
export const INVENTORY_FEATURE_KEY = 'inventory';
export { InventoryPage } from './pages/InventoryPage';
export { useInventoryProducts } from './hooks/useInventoryProducts';
export { INVENTORY_UPDATED_EVENT } from './services/inventoryStorage';
