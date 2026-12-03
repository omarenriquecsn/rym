import React, { useState } from 'react';
import { isAxiosError } from 'axios';
import { Shield } from 'lucide-react';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import { useAuth } from '../hooks/useAuth';
import { changePassword } from '../services/authApi';

function apiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const body = error.response?.data as { message?: string; details?: string } | undefined;
    if (body?.details && typeof body.details === 'string') {
      return body.details;
    }
    if (body?.message && typeof body.message === 'string') {
      return body.message;
    }
  }
  return 'No se pudo cambiar la contraseña.';
}

/**
 * Cambio de contraseña para el usuario autenticado.
 */
export function AccountPage(): React.ReactElement {
  const { user, logout } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas nuevas no coinciden.');
      return;
    }
    if (!isApiBaseUrlConfigured()) {
      setError('El cambio de contraseña requiere conexión al servidor.');
      return;
    }

    setBusy(true);
    try {
      const result = await changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setSuccess(result.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-amber-500">Cuenta</p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Seguridad</h1>
        <p className="text-sm text-slate-400">
          Sesión de <span className="text-slate-200">{user?.fullName}</span> (
          {user?.email})
        </p>
      </header>

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <Shield className="h-4 w-4 text-amber-400" aria-hidden />
          Cambiar contraseña
        </h2>
        <form className="space-y-4" onSubmit={handleSubmit}>
          <label className="block text-sm text-slate-200">
            Contraseña actual
            <input
              type="password"
              autoComplete="current-password"
              required
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </label>
          <label className="block text-sm text-slate-200">
            Nueva contraseña
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </label>
          <label className="block text-sm text-slate-200">
            Confirmar nueva contraseña
            <input
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </label>
          <p className="text-xs text-slate-500">Mínimo 8 caracteres, con letras y números.</p>

          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          ) : null}
          {success ? (
            <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
              {success}
            </p>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
            >
              {busy ? 'Guardando…' : 'Actualizar contraseña'}
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-amber-500/40"
            >
              Cerrar sesión
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
