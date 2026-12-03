import type { Product } from '../../../types';
import { computeStockUrgency } from '../../inventory/utils/stockUrgency';

/**
 * Incrementa stock por compra y recalcula costo medio ponderado.
 *
 * @param product - Producto existente en inventario.
 * @param quantity - Unidades ingresadas (> 0).
 * @param unitCostPurchase - Costo unitario de esta compra.
 */
export function applyPurchaseToProduct(
  product: Product,
  quantity: number,
  unitCostPurchase: number,
): Product {
  const qty = Math.floor(quantity);
  if (qty <= 0) {
    return product;
  }
  const newStock = product.stock + qty;
  const prevStock = product.stock;
  const prevCost = product.cost;
  let newCost: number;
  if (prevStock <= 0) {
    newCost = unitCostPurchase;
  } else {
    newCost = (prevStock * prevCost + qty * unitCostPurchase) / newStock;
  }
  const now = new Date().toISOString();
  return {
    ...product,
    stock: newStock,
    cost: newCost,
    stockUrgency: computeStockUrgency(newStock, product.minStock),
    updatedAt: now,
  };
}
