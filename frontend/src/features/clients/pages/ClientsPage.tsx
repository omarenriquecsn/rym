import React, { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { UserPlus } from 'lucide-react';
import type { Client } from '../../../types';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import { fetchClients, postClient, type ApiClientRow } from '../../../lib/clientsApi';

function mapApiClient(row: ApiClientRow): Client {
  return {
    id: row.id,
    fullName: row.name,
    phone: row.phone ?? undefined,
    email: row.email ?? undefined,
    address: row.address ?? undefined,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function apiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const body = error.response?.data as { message?: string } | undefined;
    if (body?.message && typeof body.message === 'string') {
      return body.message;
    }
    return error.message;
  }
  return error instanceof Error ? error.message : 'Error al guardar';
}

/**
 * Cartera de clientes desde `GET /clients` y alta con `POST /clients`.
 */
export function ClientsPage(): React.ReactElement {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async (): Promise<void> => {
    if (!isApiBaseUrlConfigured()) {
      setClients([]);
      setLoadError('Configura VITE_API_BASE_URL para cargar clientes desde el servidor.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const rows = await fetchClients();
      setClients(rows.map(mapApiClient));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'No se pudo cargar la cartera.');
      setClients([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const handleCreate = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setFormError(null);
    if (name.trim().length === 0) {
      setFormError('El nombre es obligatorio.');
      return;
    }
    void (async (): Promise<void> => {
      setSaving(true);
      try {
        await postClient({
          name: name.trim(),
          email: email.trim().length > 0 ? email.trim() : null,
          phone: phone.trim().length > 0 ? phone.trim() : null,
          address: address.trim().length > 0 ? address.trim() : null,
        });
        setName('');
        setEmail('');
        setPhone('');
        setAddress('');
        await reload();
      } catch (e) {
        setFormError(apiErrorMessage(e));
      } finally {
        setSaving(false);
      }
    })();
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-amber-500">Clientes</p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Cartera</h1>
        <p className="text-sm text-slate-400">
          Contactos sincronizados con el backend (misma sesión que ventas).
        </p>
      </header>

      {loadError ? (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
          {loadError}
        </p>
      ) : null}

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <UserPlus className="h-4 w-4 text-amber-400" aria-hidden />
          Nuevo cliente
        </h2>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleCreate}>
          <label className="block text-sm text-slate-200 sm:col-span-2">
            Nombre *
            <input
              required
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <label className="block text-sm text-slate-200">
            Email
            <input
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="block text-sm text-slate-200">
            Teléfono
            <input
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <label className="block text-sm text-slate-200 sm:col-span-2">
            Dirección
            <input
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </label>
          {formError ? (
            <p className="sm:col-span-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {formError}
            </p>
          ) : null}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving || !isApiBaseUrlConfigured()}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Guardando…' : 'Registrar cliente'}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-bento border border-slate-800/80 bg-slate-900/50 shadow-glass backdrop-blur-md">
        <div className="border-b border-slate-800/80 px-4 py-3 text-sm text-slate-400">
          {loading ? 'Cargando…' : `${clients.length} cliente${clients.length === 1 ? '' : 's'}`}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800 text-sm">
            <thead className="bg-slate-950/40 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Contacto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {clients.map((client) => (
                <tr key={client.id}>
                  <td className="px-4 py-3 font-semibold text-white">{client.fullName}</td>
                  <td className="px-4 py-3 text-slate-400">{client.email ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-400">{client.phone ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && clients.length === 0 && isApiBaseUrlConfigured() ? (
          <p className="px-4 py-6 text-center text-sm text-slate-500">Aún no hay clientes.</p>
        ) : null}
      </section>
    </div>
  );
}
