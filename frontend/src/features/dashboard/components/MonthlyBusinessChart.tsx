import React, { useMemo } from 'react';
import type { MonthBucket } from '../utils/aggregateSales';

/**
 * Props del gráfico de barras de facturación vs ganancia por mes.
 */
export interface MonthlyBusinessChartProps {
  /** Serie ya agregada (últimos meses). */
  buckets: readonly MonthBucket[];
}

/**
 * Barras comparativas ingresos / ganancia por mes (sin librerías externas).
 */
export function MonthlyBusinessChart(
  props: MonthlyBusinessChartProps,
): React.ReactElement {
  const { buckets } = props;

  const maxValue = useMemo(() => {
    let m = 1;
    for (const b of buckets) {
      m = Math.max(m, b.revenue, b.profit);
    }
    return m;
  }, [buckets]);

  if (buckets.length === 0) {
    return (
      <p className="text-sm text-slate-500">Aún no hay ventas registradas para graficar.</p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 text-xs text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-4 rounded bg-slate-500" /> Ingresos
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-4 rounded bg-amber-500" /> Ganancia
        </span>
      </div>
      <div className="flex h-48 items-end gap-2 border-b border-slate-800/80 pb-1">
        {buckets.map((bucket) => {
          const revH = Math.round((bucket.revenue / maxValue) * 100);
          const profH = Math.round((bucket.profit / maxValue) * 100);
          return (
            <div
              key={bucket.key}
              className="flex min-w-0 flex-1 flex-col items-center gap-1"
              title={`${bucket.label}: ingresos ${bucket.revenue.toFixed(0)}, ganancia ${bucket.profit.toFixed(0)}`}
            >
              <div className="flex h-40 w-full max-w-[72px] items-end justify-center gap-1">
                <div
                  className="w-2/5 min-w-[6px] rounded-t bg-slate-600/90"
                  style={{ height: `${Math.max(revH, 2)}%` }}
                />
                <div
                  className="w-2/5 min-w-[6px] rounded-t bg-amber-500/90"
                  style={{ height: `${Math.max(profH, 2)}%` }}
                />
              </div>
              <span className="truncate text-center text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {bucket.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
