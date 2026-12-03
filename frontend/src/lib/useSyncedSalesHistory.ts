import { useCallback, useEffect, useState } from 'react';
import type { SavedSaleRecord } from './salesHistoryStorage';
import { SALES_HISTORY_UPDATED_EVENT } from './salesHistoryStorage';
import { isApiBaseUrlConfigured } from './apiBaseUrl';
import { apiSaleRowsToSavedRecords } from './mapApiSales';
import { fetchSalesList } from './salesApi';

/**
 * Historial de ventas desde `GET /sales` (márgenes incluidos).
 */
export function useSyncedSalesHistory(): SavedSaleRecord[] {
  const [sales, setSales] = useState<SavedSaleRecord[]>([]);
  const [tick, setTick] = useState(0);

  const load = useCallback(async (): Promise<void> => {
    if (!isApiBaseUrlConfigured()) {
      setSales([]);
      return;
    }
    try {
      const rows = await fetchSalesList(500);
      setSales(apiSaleRowsToSavedRecords(rows));
    } catch {
      setSales([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, tick]);

  useEffect(() => {
    const bump = (): void => {
      setTick((n) => n + 1);
    };
    window.addEventListener(SALES_HISTORY_UPDATED_EVENT, bump);
    return () => {
      window.removeEventListener(SALES_HISTORY_UPDATED_EVENT, bump);
    };
  }, []);

  return sales;
}
