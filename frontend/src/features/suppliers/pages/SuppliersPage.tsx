import React, { useCallback, useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { Building2 } from 'lucide-react';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import {
  fetchSuppliers,
  postSupplier,
  type ApiSupplierRow,
} from '../../../lib/suppliersApi';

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
 * Cartera de proveedores (`GET` / `POST /suppliers`).
 */
export function SuppliersPage(): React.ReactElement {
  const [suppliers, setSuppliers] = useState<ApiSupplierRow[]>([]);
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
      setSuppliers([]);
      setLoadError('Configura VITE_API_BASE_URL para cargar proveedores desde el servidor.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      setSuppliers(await fetchSuppliers());
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : 'No se pudo cargar la lista de proveedores.');
      setSuppliers([]);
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
      setFormError('El nombre del proveedor es obligatorio.');
      return;
    }
    void (async (): Promise<void> => {
      setSaving(true);
      try {
        await postSupplier({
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
        <p className="text-xs uppercase tracking-[0.3em] text-amber-500">Proveedores</p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Cartera de proveedores</h1>
        <p className="text-sm text-slate-400">
          Registra quién te surte repuestos; luego podrás asignarlos al dar de alta productos en
          inventario.
        </p>
      </header>

      {loadError ? (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
          {loadError}
        </p>
      ) : null}

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <Building2 className="h-4 w-4 text-amber-400" aria-hidden />
          Nuevo proveedor
        </h2>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleCreate}>
          <label className="block text-sm text-slate-200 sm:col-span-2">
            Nombre / razón social *
            <input
              required
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Autopartes del Norte"
            />
          </label>
          <label className="block text-sm text-slate-200">
            Email
            <input
              type="email"
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="block text-sm text-slate-200">
            Teléfono
            <input
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
            />
          </label>
          <label className="block text-sm text-slate-200 sm:col-span-2">
            Dirección
            <input
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </label>
          {formError ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200 sm:col-span-2">
              {formError}
            </p>
          ) : null}
          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={saving || !isApiBaseUrlConfigured()}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Guardando…' : 'Registrar proveedor'}
            </button>
          </div>
        </form>
      </section>

      <section className="overflow-hidden rounded-bento border border-slate-800/80 bg-slate-900/50 shadow-glass backdrop-blur-md">
        <div className="border-b border-slate-800/80 px-4 py-3 text-sm text-slate-400">
          {loading
            ? 'Cargando…'
            : `${suppliers.length} proveedor${suppliers.length === 1 ? '' : 'es'}`}
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800 text-sm">
            <thead className="bg-slate-950/40 text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Proveedor</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Teléfono</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 text-slate-200">
              {suppliers.map((supplier) => (
                <tr key={supplier.id}>
                  <td className="px-4 py-3 font-semibold text-white">{supplier.name}</td>
                  <td className="px-4 py-3 text-slate-400">{supplier.email ?? '—'}</td>
                  <td className="px-4 py-3 text-slate-400">{supplier.phone ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!loading && suppliers.length === 0 && isApiBaseUrlConfigured() ? (
          <p className="px-4 py-6 text-center text-sm text-slate-500">
            Aún no hay proveedores. Registra el primero arriba.
          </p>
        ) : null}
      </section>
    </div>
  );
}
