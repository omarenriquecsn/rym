/**
 * Punto de entrada del modulo de Ventas.
 */
export const SALES_FEATURE_KEY = 'sales';
export { SalesPage } from './pages/SalesPage';
export type { SaleCartLine } from './types/saleCart';
export { saleLineSubtotal } from './types/saleCart';
export {
  committedQuantityForProduct,
  validateCartLineAddition,
  validateLineAgainstStock,
} from './utils/validateSaleStock';
