import { isAxiosError } from 'axios';
import type { Product } from '../types';
import { isApiBaseUrlConfigured } from './apiBaseUrl';
import { mapApiProductFull } from './mapApiProduct';
import { fetchProductByBarcode } from './productsApi';

export type ResolveProductByBarcodeResult =
  | { ok: true; product: Product }
  | { ok: false; message: string };

/**
 * Busca un producto por código de barras en el API o en la lista local (solo demo).
 */
export async function resolveProductByBarcode(
  code: string,
  localProducts: readonly Product[],
): Promise<ResolveProductByBarcodeResult> {
  const trimmed = code.trim();
  if (trimmed.length === 0) {
    return { ok: false, message: 'Código de barras vacío.' };
  }

  if (isApiBaseUrlConfigured()) {
    try {
      const row = await fetchProductByBarcode(trimmed);
      return { ok: true, product: mapApiProductFull(row) };
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 404) {
        return { ok: false, message: 'No hay producto registrado con ese código de barras.' };
      }
      const body = isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)
        : undefined;
      if (body?.message && typeof body.message === 'string') {
        return { ok: false, message: body.message };
      }
      return { ok: false, message: 'No se pudo consultar el producto. Verifica la conexión al servidor.' };
    }
  }

  const found = localProducts.find(
    (p) => (p.barcode?.trim().toLowerCase() ?? '') === trimmed.toLowerCase(),
  );
  if (!found) {
    return { ok: false, message: 'No hay producto con ese código en el inventario local.' };
  }
  return { ok: true, product: found };
}
