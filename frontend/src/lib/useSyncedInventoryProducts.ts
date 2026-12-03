import { useCallback, useEffect, useState } from "react";
import type { Product } from "../types";
import { isApiBaseUrlConfigured } from "./apiBaseUrl";
import { mapApiProductFull } from "./mapApiProduct";
import { SearchSales as fetchProductsFull } from "./productsApi";
import { INVENTORY_UPDATED_EVENT } from "../features/inventory/services/inventoryStorage";

/**
 * Inventario de solo lectura desde `GET /products`.
 */

export function useSyncedInventoryProducts(searchTerm: string): Product[] {
  // 1. El estado debe guardar los productos ya mapeados (Product[])
  const [products, setProducts] = useState<Product[]>([]);
  const [tick, setTick] = useState(0);

  // 2. Incluimos 'searchTerm' como dependencia para que 'load' siempre use el término actual
  const load = useCallback(async (): Promise<void> => {
    if (!isApiBaseUrlConfigured()) {
      setProducts([]);
      return;
    }
    try {
      const rows = await fetchProductsFull(searchTerm);
      // Aquí se hace la conversión de ApiProductFullRow a Product
      setProducts(rows.map(mapApiProductFull));
    } catch (error) {
      console.error("Error cargando productos:", error);
      setProducts([]);
    }
  }, [searchTerm]); // Reacciona si el término de búsqueda cambia

  // 3. Sincronización: Se ejecuta cuando cambia 'load' (por el searchTerm) o cuando se dispara el 'tick'
  useEffect(() => {
    void load();
  }, [load, tick]);

  // 4. Escuchador del evento personalizado para forzar la recarga (Sincronización en tiempo real local)
  useEffect(() => {
    const bump = (): void => {
      setTick((n) => n + 1);
    };
    window.addEventListener(INVENTORY_UPDATED_EVENT, bump);
    return () => {
      window.removeEventListener(INVENTORY_UPDATED_EVENT, bump);
    };
  }, []);

  return products;
}
