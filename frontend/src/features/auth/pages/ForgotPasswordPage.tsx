import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { Copy } from 'lucide-react';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import { AuthScreenLayout } from '../components/AuthScreenLayout';
import { requestPasswordReset } from '../services/authApi';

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
  return 'No se pudo procesar la solicitud. Intenta más tarde.';
}

async function copyText(value: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }
  const area = document.createElement('textarea');
  area.value = value;
  document.body.appendChild(area);
  area.select();
  document.execCommand('copy');
  document.body.removeChild(area);
}

/**
 * Recuperación sin correo: muestra un código de un solo uso en pantalla.
 */
export function ForgotPasswordPage(): React.ReactElement {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Awaited<ReturnType<typeof requestPasswordReset>> | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<'code' | 'url' | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);
    setResult(null);
    setCopied(null);

    if (!isApiBaseUrlConfigured()) {
      setError('Configura VITE_API_BASE_URL para usar recuperación de contraseña.');
      return;
    }

    setBusy(true);
    try {
      const data = await requestPasswordReset(identifier);
      setResult(data);
    } catch (e) {
      setError(apiErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async (kind: 'code' | 'url', value: string): Promise<void> => {
    try {
      await copyText(value);
      setCopied(kind);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setError('No se pudo copiar. Selecciona el texto manualmente.');
    }
  };

  const showCode = result?.delivery === 'screen' && result.resetCode;

  return (
    <AuthScreenLayout
      showBrandLogo
      title="Recuperar contraseña"
      subtitle="Sin correo: obtendrás un código en esta pantalla"
      footer={
        <p className="text-center text-xs text-slate-500">
          <Link className="text-amber-400 hover:text-amber-300" to="/login">
            Volver al inicio de sesión
          </Link>
        </p>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block text-sm font-medium text-slate-200">
          Usuario o correo
          <input
            type="text"
            autoComplete="username"
            required
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/40 focus:border-amber-500 focus:ring-2"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="Ej. admin"
            disabled={Boolean(showCode)}
          />
        </label>

        {error ? (
          <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        ) : null}

        {result ? (
          <div className="space-y-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-3 text-sm text-emerald-100">
            <p>{result.message}</p>
            {showCode ? (
              <>
                <div className="rounded-lg bg-slate-950/60 px-3 py-3 text-center">
                  <p className="text-[10px] uppercase tracking-widest text-slate-500">
                    Código (expira en {result.expiresInMinutes} min)
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold tracking-[0.2em] text-amber-300">
                    {result.resetCode}
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => void handleCopy('code', result.resetCode ?? '')}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-600 px-3 py-2 text-xs font-semibold text-slate-100 hover:border-amber-500/50"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden />
                    {copied === 'code' ? 'Copiado' : 'Copiar código'}
                  </button>
                  {result.resetUrl ? (
                    <Link
                      to={`/reset-password?code=${encodeURIComponent(result.resetCode ?? '')}`}
                      className="inline-flex flex-1 items-center justify-center rounded-lg bg-amber-500 px-3 py-2 text-center text-xs font-semibold text-slate-950 hover:bg-amber-400"
                    >
                      Restablecer ahora
                    </Link>
                  ) : null}
                </div>
                {result.resetUrl ? (
                  <button
                    type="button"
                    onClick={() => void handleCopy('url', result.resetUrl ?? '')}
                    className="w-full text-left text-xs text-emerald-200/80 underline"
                  >
                    {copied === 'url' ? 'Enlace copiado' : 'Copiar enlace completo'}
                  </button>
                ) : null}
              </>
            ) : result.delivery === 'email' ? (
              <p className="text-xs text-emerald-200/80">
                Revisa la bandeja de entrada del correo configurado para este usuario.
              </p>
            ) : null}
          </div>
        ) : null}

        {!showCode ? (
          <button
            type="submit"
            disabled={busy}
            className="flex w-full items-center justify-center rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-60"
          >
            {busy ? 'Generando código…' : 'Obtener código de recuperación'}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setIdentifier('');
            }}
            className="flex w-full items-center justify-center rounded-lg border border-slate-600 px-3 py-2 text-sm font-semibold text-slate-200 hover:border-amber-500/40"
          >
            Solicitar otro código
          </button>
        )}
      </form>
    </AuthScreenLayout>
  );
}
