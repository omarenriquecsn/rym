import * as supplierRepository from "../repositories/supplier.repository";
import type { CreateSupplierInput, SupplierView } from "../interfaces/supplier.interface";

function map(row: {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  createdAt: Date;
  updatedAt: Date;
}): SupplierView {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listSuppliers(): Promise<SupplierView[]> {
  const rows = await supplierRepository.findManySuppliers();
  return rows.map(map);
}

export async function createSupplier(
  input: CreateSupplierInput
): Promise<SupplierView> {
  const created = await supplierRepository.createSupplier({
    name: input.name,
    email: input.email ?? null,
    phone: input.phone ?? null,
    address: input.address ?? null,
  });
  return map(created);
}
