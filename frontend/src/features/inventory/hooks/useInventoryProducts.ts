// import { useCallback, useEffect, useState } from 'react';
// import type { Product } from '../../../types';
// import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
// import {
//   mapApiProductFull,
//   productToCreateApiBody,
//   productToPatchApiBody,
// } from '../../../lib/mapApiProduct';
// import {
//   deleteProduct as deleteProductApi,
//   fetchProductsFull,
//   patchProduct,
//   postProduct,
// } from '../../../lib/productsApi';
// import { INVENTORY_UPDATED_EVENT } from '../services/inventoryStorage';

// export interface UseInventoryProductsResult {
//   products: Product[];
//   loading: boolean;
//   error: string | null;
//   addProduct: (product: Product) => Promise<void>;
//   updateProduct: (product: Product) => Promise<void>;
//   removeProduct: (id: string) => Promise<void>;
// }

// /**
//  * Inventario editable sincronizado con el backend.
//  */
// export function useInventoryProducts(): UseInventoryProductsResult {
//   const [products, setProducts] = useState<Product[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   const refresh = useCallback(async (): Promise<void> => {
//     if (!isApiBaseUrlConfigured()) {
//       setProducts([]);
//       setLoading(false);
//       setError('Configura VITE_API_BASE_URL en el frontend para conectar con el servidor.');
//       return;
//     }
//     setLoading(true);
//     try {
//       const rows = await fetchProductsFull();
//       setProducts(rows.items.map(mapApiProductFull));
//       setError(null);
//     } catch (e) {
//       setError(e instanceof Error ? e.message : 'No se pudo cargar el inventario');
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     void refresh();
//   }, [refresh]);

//   useEffect(() => {
//     const bump = (): void => {
//       void refresh();
//     };
//     window.addEventListener(INVENTORY_UPDATED_EVENT, bump);
//     return () => {
//       window.removeEventListener(INVENTORY_UPDATED_EVENT, bump);
//     };
//   }, [refresh]);

//   const addProduct = useCallback(async (product: Product): Promise<void> => {
//     await postProduct(productToCreateApiBody(product));
//     window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
//   }, []);

//   const updateProduct = useCallback(async (product: Product): Promise<void> => {
//     await patchProduct(product.id, productToPatchApiBody(product));
//     window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
//   }, []);

//   const removeProduct = useCallback(async (id: string): Promise<void> => {
//     await deleteProductApi(id);
//     window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
//   }, []);

//   return { products, loading, error, addProduct, updateProduct, removeProduct };
// }
import { useCallback, useEffect, useState } from 'react';
import type { Product } from '../../../types';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import {
  mapApiProductFull,
  productToCreateApiBody,
  productToPatchApiBody,
} from '../../../lib/mapApiProduct';
import {
  deleteProduct as deleteProductApi,
  fetchProductsFull,
  patchProduct,
  postProduct,
} from '../../../lib/productsApi';
import { INVENTORY_UPDATED_EVENT } from '../services/inventoryStorage';

export interface UseInventoryProductsResult {
  products: Product[];
  loading: boolean;
  error: string | null;
  page: number;
  totalPages: number;
  totalItems: number;
  setPage: (page: number) => void;
  addProduct: (product: Product) => Promise<void>;
  updateProduct: (product: Product) => Promise<void>;
  removeProduct: (id: string) => Promise<void>;
  normalStockCount: number
}


interface UseInventoryProductsOptions {
  page?: number;
  pageSize?: number;
  search?: string;     // Añadimos el término de búsqueda
  category?: string;
}

/**
 * Inventario editable sincronizado con el backend y paginado.
 */
export function useInventoryProducts(options: UseInventoryProductsOptions = {}): UseInventoryProductsResult {

  const { page: initialPage = 1, pageSize = 19, search = '' } = options;

  const [products, setProducts] = useState<Product[]>([]);
  const [normalStockCount, setNormalStockCount] = useState(Number)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Nuevos estados para controlar la paginación
  const [page, setPage] = useState(initialPage);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);


  
  // Sincronizar el estado interno de la página si cambia desde afuera
  useEffect(() => {
    setPage(initialPage);
  }, [initialPage])

  const refresh = useCallback(async (): Promise<void> => {
    if (!isApiBaseUrlConfigured()) {
      setProducts([]);
      setLoading(false);
      setError('Configura VITE_API_BASE_URL en el frontend para conectar con el servidor.');
      return;
    }
    setLoading(true);
    try {
      // Pasamos de forma dinámica la página y el tamaño del bloque a la API
      const res = await fetchProductsFull(page, pageSize, search);
      
      setProducts(res.items.map(mapApiProductFull));
      setTotalPages(res.totalPages);
      setTotalItems(res.total);
      setNormalStockCount(res.normalStockCount)
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo cargar el inventario');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search]); // Al poner 'page' aquí, cambiar de página recreará el 'refresh' e iniciará la recarga

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const bump = (): void => {
      void refresh();
    };
    window.addEventListener(INVENTORY_UPDATED_EVENT, bump);
    return () => {
      window.removeEventListener(INVENTORY_UPDATED_EVENT, bump);
    };
  }, [refresh]);

  const addProduct = useCallback(async (product: Product): Promise<void> => {
    await postProduct(productToCreateApiBody(product));
    window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
  }, []);

  const updateProduct = useCallback(async (product: Product): Promise<void> => {
    await patchProduct(product.id, productToPatchApiBody(product));
    window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
  }, []);

  const removeProduct = useCallback(async (id: string): Promise<void> => {
    await deleteProductApi(id);
    window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
  }, []);

  return { 
    normalStockCount,
    products, 
    loading, 
    error, 
    page, 
    totalPages, 
    totalItems, 
    setPage, 
    addProduct, 
    updateProduct, 
    removeProduct,
  };
}