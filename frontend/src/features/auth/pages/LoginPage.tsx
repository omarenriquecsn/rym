import React, { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { BrandLogo } from '../../../components/brand/BrandLogo';
import type { LoginCredentials } from '../../../types';
import { useAuth } from '../hooks/useAuth';

/**
 * Formulario de acceso al panel interno; persiste el JWT en `localStorage`.
 */
export function LoginPage(): React.ReactElement {
  const { login, isAuthenticated, isBootstrapping } = useAuth();
  const location = useLocation();
  const from =
    typeof location.state === 'object' &&
    location.state !== null &&
    'from' in location.state &&
    typeof (location.state as { from?: unknown }).from === 'string'
      ? (location.state as { from: string }).from
      : '/dashboard';

  const [credentials, setCredentials] = useState<LoginCredentials>({
    email: '',
    password: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (isBootstrapping) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">
        Verificando sesión…
      </main>
    );
  }

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await login(credentials);
    } catch {
      setError('No se pudo iniciar sesión. Verifica tus credenciales o el API.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="flex min-h-screen flex-col justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <section className="mx-auto w-full max-w-md rounded-bento border border-slate-800/80 bg-slate-900/50 p-6 shadow-glass backdrop-blur-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <BrandLogo size="hero" />
          <p className="mt-3 text-sm text-slate-400">Acceso al panel de operaciones</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="flex items-center justify-between gap-2">
            <span className="block text-sm font-medium text-slate-200">Usuario o correo</span>
            {/* <Link
              className="text-xs font-semibold text-amber-400 hover:text-amber-300"
              to="/forgot-password"
            >
              ¿Olvidaste tu contraseña?
            </Link> */}
          </div>
          <label className="block text-sm font-medium text-slate-200">
            <span className="sr-only">Usuario o correo</span>
            <input
              type="text"
              autoComplete="username"
              required
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/40 focus:border-amber-500 focus:ring-2"
              value={credentials.email}
              onChange={(event) =>
                setCredentials((prev) => ({ ...prev, email: event.target.value }))
              }
            />
          </label>
          <label className="block text-sm font-medium text-slate-200">
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              required
              className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/40 focus:border-amber-500 focus:ring-2"
              value={credentials.password}
              onChange={(event) =>
                setCredentials((prev) => ({ ...prev, password: event.target.value }))
              }
            />
          </label>

          {error ? (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-slate-500">
          ¿Solo consultas?{' '}
          <Link className="text-amber-400 hover:text-amber-300" to="/catalog">
            Ver catálogo público
          </Link>
        </p>
      </section>
    </main>
  );
}
