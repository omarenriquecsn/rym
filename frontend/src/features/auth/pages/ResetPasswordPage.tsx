import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import { AuthScreenLayout } from '../components/AuthScreenLayout';
import { resetPasswordWithCredential } from '../services/authApi';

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
  return 'No se pudo actualizar la contraseña.';
}

/**
 * Restablece la contraseña con código de pantalla o enlace con token.
 */
export function ResetPasswordPage(): React.ReactElement {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialCode = useMemo(
    () => searchParams.get('code')?.trim() ?? searchParams.get('token')?.trim() ?? '',
    [searchParams],
  );

  const [credential, setCredential] = useState(initialCode);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmed = credential.trim();
    if (trimmed.length === 0) {
      setError('Ingresa el código de recuperación (formato XXXX-XXXX).');
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }
    if (!isApiBaseUrlConfigured()) {
      setError('Configura VITE_API_BASE_URL.');
      return;
    }

    const isCode = trimmed.length <= 12 && !/^[a-f0-9]{32,}$/i.test(trimmed.replace(/-/g, ''));
    const payload = isCode
      ? { code: trimmed, password, confirmPassword }
      : { token: trimmed, password, confirmPassword };

    setBusy(true);
    try {
      const result = await resetPasswordWithCredential(payload);
      setSuccess(result.message);
      window.setTimeout(() => {
        void navigate('/login', { replace: true });
      }, 2000);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreenLayout
      showBrandLogo
      title="Nueva contraseña"
      subtitle="Código de recuperación + contraseña nueva"
      footer={
        <p className="text-center text-xs text-slate-500">
          <Link className="text-amber-400 hover:text-amber-300" to="/forgot-password">
            Solicitar nuevo código
          </Link>
          {' · '}
          <Link className="text-amber-400 hover:text-amber-300" to="/login">
            Iniciar sesión
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-200">
          Código de recuperación
          <input
            type="text"
            autoComplete="one-time-code"
            required
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 font-mono text-sm uppercase tracking-widest text-slate-100 outline-none ring-amber-500/40 focus:border-amber-500 focus:ring-2"
            value={credential}
            onChange={(event) => setCredential(event.target.value.toUpperCase())}
            placeholder="XXXX-XXXX"
          />
        </label>
        <label className="block text-sm font-medium text-slate-200">
          Nueva contraseña
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/40 focus:border-amber-500 focus:ring-2"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <label className="block text-sm font-medium text-slate-200">
          Confirmar contraseña
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/40 focus:border-amber-500 focus:ring-2"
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

        <button
          type="submit"
          disabled={busy}
          className="flex w-full items-center justify-center rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
        >
          {busy ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </AuthScreenLayout>
  );
}
