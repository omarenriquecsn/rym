import * as clientRepository from "../repositories/client.repository";
import type { ClientView, CreateClientInput } from "../interfaces/client.interface";

function map(row: {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  address: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ClientView {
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

export async function listClients(): Promise<ClientView[]> {
  const rows = await clientRepository.findManyClients();
  return rows.map(map);
}

export async function createClient(input: CreateClientInput): Promise<ClientView> {
  const created = await clientRepository.createClient({
    name: input.name,
    email: input.email ?? null,
    phone: input.phone ?? null,
    address: input.address ?? null,
  });
  return map(created);
}
