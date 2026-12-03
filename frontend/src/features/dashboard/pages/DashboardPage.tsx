import React, { useMemo } from 'react';
import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { MonthlyBusinessChart } from '../components/MonthlyBusinessChart';
import {
  aggregateByProduct,
  bottomProductsByQuantity,
  filterSalesInMonth,
  recommendationForHighRotation,
  recommendationForLowRotation,
  summarizeLastMonths,
  topProductsByQuantity,
} from '../utils/aggregateSales';
import { collectStockAlerts } from '../../../lib/collectStockAlerts';
import { useSyncedSalesHistory } from '../../../lib/useSyncedSalesHistory';
import {useInventoryProducts} from '../../inventory/hooks/useInventoryProducts'

/**
 * Tablero: KPIs, alertas de stock, ventas del mes, rankings y tendencia de negocio.
 */
export function DashboardPage(): React.ReactElement {
  const sales = useSyncedSalesHistory();
  const {totalItems, normalStockCount, products} = useInventoryProducts()
  const alerts = useMemo(() => collectStockAlerts(products), [products]);



  const salesThisMonth = useMemo(() => filterSalesInMonth(sales, new Date()), [sales]);
  const monthRevenue = useMemo(
    () => salesThisMonth.reduce((s, r) => s + r.totalRevenue, 0),
    [salesThisMonth],
  );
  const monthProfit = useMemo(
    () => salesThisMonth.reduce((s, r) => s + r.totalProfit, 0),
    [salesThisMonth],
  );
  const monthCurrency = salesThisMonth[0]?.currency ?? products[0]?.currency ?? 'USD';

  const byProductMonth = useMemo(
    () => aggregateByProduct(salesThisMonth),
    [salesThisMonth],
  );
  const top5 = useMemo(() => topProductsByQuantity(byProductMonth, 5), [byProductMonth]);
  const bottom5 = useMemo(
    () => bottomProductsByQuantity(products, byProductMonth, 5),
    [products, byProductMonth],
  );
  const chartBuckets = useMemo(() => summarizeLastMonths(sales, 6), [sales]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-amber-500">Dashboard</p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Resumen operativo</h1>
        <p className="text-sm text-slate-400">
          Ventas del mes, márgenes, rotación y alertas de inventario (sincronizado con el API si está
          configurado).
        </p>
      </header>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <article className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <p className="text-xs uppercase tracking-wide text-slate-500">Referencias</p>
          <p className="mt-2 text-3xl font-semibold text-white">{totalItems || 0}</p>
          <p className="text-sm text-slate-400">SKU en inventario</p>
        </article>
        <article className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <p className="text-xs uppercase tracking-wide text-slate-500">Ingresos del mes</p>
          <p className="mt-2 text-2xl font-semibold text-sky-300">
            {monthCurrency} {monthRevenue.toFixed(2)}
          </p>
          <p className="text-sm text-slate-400">Suma de ventas cerradas</p>
        </article>
        <article className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <p className="text-xs uppercase tracking-wide text-slate-500">Ganancia del mes</p>
          <p className="mt-2 text-2xl font-semibold text-emerald-300">
            {monthCurrency} {monthProfit.toFixed(2)}
          </p>
          <p className="text-sm text-slate-400">Precio venta − costo, por línea</p>
        </article>
        <article className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <p className="text-xs uppercase tracking-wide text-slate-500">Alertas activas</p>
          <p className="mt-2 text-3xl font-semibold text-amber-400">{alerts.length}</p>
          <p className="text-sm text-slate-400">Stock crítico</p>
        </article>
        <article className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <p className="text-xs uppercase tracking-wide text-slate-500">Cobertura mínima</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-400">
            {normalStockCount || 0}
          </p>
          <p className="text-sm text-slate-400">En nivel seguro</p>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-400" aria-hidden />
            <h2 className="text-lg font-semibold text-slate-50">Top 5 vendidos este mes</h2>
          </div>
          {top5.length === 0 ? (
            <p className="text-sm text-slate-500">Sin ventas registradas en el mes actual.</p>
          ) : (
            <ol className="space-y-3">
              {top5.map((row, index) => (
                <li
                  key={row.productId}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/40 px-3 py-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-amber-500/90">#{index + 1}</p>
                      <p className="font-semibold text-slate-100">{row.name}</p>
                      <p className="text-xs text-slate-500">{row.sku}</p>
                    </div>
                    <div className="text-right text-xs text-slate-400">
                      <p>
                        <span className="font-semibold text-slate-200">{row.quantity}</span> uds.
                      </p>
                      <p className="text-emerald-300/90">+{monthCurrency} {row.profit.toFixed(2)}</p>
                    </div>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {recommendationForHighRotation(index, row.quantity)}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </article>

        <article className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <div className="mb-3 flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-amber-400" aria-hidden />
            <h2 className="text-lg font-semibold text-slate-50">Menor rotación este mes</h2>
          </div>
          {products.length === 0 ? (
            <p className="text-sm text-slate-500">Sin productos en inventario.</p>
          ) : (
            <ul className="space-y-3">
              {bottom5.map((row) => (
                <li
                  key={row.productId}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/40 px-3 py-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-slate-100">{row.name}</p>
                      <p className="text-xs text-slate-500">{row.sku}</p>
                    </div>
                    <p className="text-xs text-slate-400">
                      <span className="font-semibold text-slate-200">{row.quantity}</span> uds.
                    </p>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-400">
                    {recommendationForLowRotation(row.quantity)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <h2 className="mb-2 text-lg font-semibold text-slate-50">Tendencia del negocio</h2>
        <p className="mb-4 text-xs text-slate-500">
          Últimos 6 meses: barras grises = ingresos por ventas, ámbar = ganancia estimada.
        </p>
        <MonthlyBusinessChart buckets={chartBuckets} />
      </section>

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <div className="mb-4 flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-400" aria-hidden />
          <h2 className="text-lg font-semibold text-slate-50">Alertas de inventario</h2>
        </div>
        {alerts.length === 0 ? (
          <p className="text-sm text-slate-400">Sin alertas por ahora.</p>
        ) : (
          <ul className="space-y-3">
            {alerts.map((alert) => (
              <li
                key={`${alert.productId}-${alert.severity}`}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-950/40 px-3 py-2"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-100">{alert.name}</p>
                  <p className="text-xs text-slate-500">{alert.sku}</p>
                </div>
                <div className="text-right text-xs text-slate-400">
                  <p>
                    Stock: <span className="font-semibold text-slate-100">{alert.stock}</span>
                  </p>
                  <p>
                    Mín: <span className="font-semibold text-slate-100">{alert.minStock}</span>
                  </p>
                  <p className="mt-1 text-[11px] uppercase tracking-wide text-amber-400">
                    {alert.severity === 'out_of_stock' ? 'Agotado' : 'Bajo mínimo'}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

    </div>
  );
}
