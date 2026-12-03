import { http } from './http';

type ApiOk<T> = { success: boolean; data: T };

export interface ApiSaleListRow {
  id: string;
  productId: string;
  productName: string;
  productSku: string | null;
  currency: string;
  clientId: string | null;
  quantity: number;
  precioUnitario: string;
  precioCompraUnit: string;
  total: string;
  gananciaNeta: string;
  createdAt: string;
}

export interface PostSaleBody {
  productId: string;
  quantity: number;
  clientId?: string | null;
  /** Precio unitario cobrado (si difiere del precio de lista). */
  precioUnitario?: string;
}

export async function fetchSalesList(limit = 500): Promise<ApiSaleListRow[]> {
  const { data } = await http.get<ApiOk<ApiSaleListRow[]>>('/sales', { params: { limit } });
  return data.data;
}

export async function postSale(body: PostSaleBody): Promise<unknown> {
  const { data } = await http.post<ApiOk<unknown>>('/sales', body);
  return data.data;
}
