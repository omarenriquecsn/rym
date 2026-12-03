import React from 'react';
import { AlertTriangle } from 'lucide-react';
import type { StockAlert } from '../../../types';

/**
 * Props del banner de alertas de inventario.
 */
export interface InventoryAlertsBannerProps {
  /** Alertas activas (agotado o bajo mínimo). */
  alerts: readonly StockAlert[];
}

/**
 * Franja informativa con resumen de alertas de stock en la vista de inventario.
 */
export function InventoryAlertsBanner(
  props: InventoryAlertsBannerProps,
): React.ReactElement | null {
  const { alerts } = props;
  if (alerts.length === 0) {
    return null;
  }
  const preview = alerts.slice(0, 3).map((a) => a.sku);
  const extra = alerts.length - preview.length;

  return (
    <div className="flex flex-col gap-2 rounded-bento border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-sm text-amber-100 md:flex-row md:items-center md:justify-between">
      <div className="flex items-start gap-2">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <div>
          <p className="font-semibold text-amber-50">
            {alerts.length} alerta{alerts.length === 1 ? '' : 's'} de stock
          </p>
          <p className="text-xs text-amber-200/90">
            {preview.join(', ')}
            {extra > 0 ? ` y ${extra} más` : ''}
          </p>
        </div>
      </div>
      <p className="text-xs text-amber-200/80 md:text-right">
        Revisa stock mínimo o compra a proveedor.
      </p>
    </div>
  );
}
