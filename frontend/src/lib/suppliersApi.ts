import { http } from './http';

type ApiOk<T> = { success: boolean; data: T };

export interface ApiSupplierRow {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PostSupplierBody {
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
}

export async function fetchSuppliers(): Promise<ApiSupplierRow[]> {
  const { data } = await http.get<ApiOk<ApiSupplierRow[]>>('/suppliers');
  return data.data;
}

export async function postSupplier(body: PostSupplierBody): Promise<ApiSupplierRow> {
  const { data } = await http.post<ApiOk<ApiSupplierRow>>('/suppliers', body);
  return data.data;
}

export function suppliersToSelectOptions(
  rows: readonly ApiSupplierRow[],
): { value: string; label: string }[] {
  return rows
    .map((row) => ({ value: row.id, label: row.name.trim() }))
    .sort((a, b) => a.label.localeCompare(b.label, 'es', { sensitivity: 'base' }));
}
