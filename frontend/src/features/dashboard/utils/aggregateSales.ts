import type { Product } from '../../../types';
import type { SavedSaleRecord } from '../../../lib/salesHistoryStorage';

export interface ProductMonthAgg {
  productId: string;
  sku: string;
  name: string;
  quantity: number;
  revenue: number;
  profit: number;
}

export interface MonthBucket {
  /** Clave `YYYY-MM`. */
  key: string;
  /** Etiqueta corta para UI. */
  label: string;
  revenue: number;
  profit: number;
}

/**
 * Ventas cuya fecha `soldAt` cae en el mes calendario de `reference`.
 */
export function filterSalesInMonth(
  sales: readonly SavedSaleRecord[],
  reference: Date,
): SavedSaleRecord[] {
  const y = reference.getFullYear();
  const m = reference.getMonth();
  return sales.filter((sale) => {
    const d = new Date(sale.soldAt);
    return d.getFullYear() === y && d.getMonth() === m;
  });
}

/**
 * Agrega cantidades, ingresos y ganancia por producto dentro del subconjunto de ventas dado.
 */
export function aggregateByProduct(
  salesSubset: readonly SavedSaleRecord[],
): Map<string, ProductMonthAgg> {
  const map = new Map<string, ProductMonthAgg>();
  for (const sale of salesSubset) {
    for (const line of sale.lines) {
      const prev = map.get(line.productId);
      if (prev) {
        prev.quantity += line.quantity;
        prev.revenue += line.lineRevenue;
        prev.profit += line.lineProfit;
      } else {
        map.set(line.productId, {
          productId: line.productId,
          sku: line.sku,
          name: line.name,
          quantity: line.quantity,
          revenue: line.lineRevenue,
          profit: line.lineProfit,
        });
      }
    }
  }
  return map;
}

/**
 * Top N productos por unidades vendidas en el conjunto agregado.
 */
export function topProductsByQuantity(
  byProduct: ReadonlyMap<string, ProductMonthAgg>,
  limit: number,
): ProductMonthAgg[] {
  return [...byProduct.values()]
    .sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
    .slice(0, limit);
}

/**
 * Productos del inventario con menos unidades vendidas en el mes (incluye 0 ventas).
 */
export function bottomProductsByQuantity(
  products: readonly Product[],
  byProduct: ReadonlyMap<string, ProductMonthAgg>,
  limit: number,
): ProductMonthAgg[] {
  const rows: ProductMonthAgg[] = products.map((p) => {
    const hit = byProduct.get(p.id);
    if (hit) {
      return hit;
    }
    return {
      productId: p.id,
      sku: p.sku,
      name: p.name,
      quantity: 0,
      revenue: 0,
      profit: 0,
    };
  });
  return rows.sort((a, b) => a.quantity - b.quantity || a.revenue - b.revenue).slice(0, limit);
}

/**
 * Texto breve de recomendación para un producto de alta rotación (top).
 */
export function recommendationForHighRotation(rank: number, quantity: number): string {
  if (rank === 0 && quantity >= 8) {
    return 'Demanda muy alta: considere aumentar stock de seguridad y negociar precio por volumen con el proveedor.';
  }
  if (quantity >= 4) {
    return 'Buena rotación: mantenga disponibilidad y revise margen frente al costo medio actual.';
  }
  return 'Rotación positiva: puede reforzar surtido si el margen lo permite.';
}

/**
 * Texto breve para productos con poca salida en el mes.
 */
export function recommendationForLowRotation(quantity: number): string {
  if (quantity === 0) {
    return 'Sin ventas este mes: evalúe visibilidad en mostrador, precio o empaquetado con accesorios relacionados.';
  }
  return 'Baja rotación: pruebe promoción breve o ajuste de precio; evite sobrecompra hasta normalizar salidas.';
}

/**
 * Resúmenes de los últimos `monthCount` meses calendarios (incluye mes actual).
 */
export function summarizeLastMonths(
  sales: readonly SavedSaleRecord[],
  monthCount: number,
): MonthBucket[] {
  const now = new Date();
  const buckets: MonthBucket[] = [];
  for (let i = monthCount - 1; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('es', { month: 'short', year: '2-digit' });
    const inMonth = filterSalesInMonth(sales, d);
    const revenue = inMonth.reduce((s, sale) => s + sale.totalRevenue, 0);
    const profit = inMonth.reduce((s, sale) => s + sale.totalProfit, 0);
    buckets.push({ key, label, revenue, profit });
  }
  return buckets;
}
