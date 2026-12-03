import { http } from './http';

type ApiOk<T> = { success: boolean; data: T };

export interface ApiClientRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PostClientBody {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}

export async function fetchClients(): Promise<ApiClientRow[]> {
  const { data } = await http.get<ApiOk<ApiClientRow[]>>('/clients');
  return data.data;
}

export async function postClient(body: PostClientBody): Promise<ApiClientRow> {
  const { data } = await http.post<ApiOk<ApiClientRow>>('/clients', body);
  return data.data;
}
