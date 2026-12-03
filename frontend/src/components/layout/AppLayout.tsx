import React from 'react';
import { Outlet } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../features/auth';
import { isApiBaseUrlConfigured } from '../../lib/apiBaseUrl';
import { BrandLogo } from '../brand/BrandLogo';
import { DesktopSidebar } from './DesktopSidebar';
import { MobileBottomNav } from './MobileBottomNav';

/**
 * Layout principal con sidebar en escritorio y barra inferior en móvil.
 */
export function AppLayout(): React.ReactElement {
  const { logout, user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <DesktopSidebar />
      <div className="md:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/80 px-4 py-3 backdrop-blur-md md:hidden">
          <BrandLogo to="/dashboard" size="sm" />
          <div className="flex items-center gap-2">
            <div className="hidden text-right text-xs text-slate-400 sm:block">
              <p className="font-semibold text-slate-100">{user?.fullName}</p>
              <p className="max-w-[140px] truncate">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900/60 text-slate-200 hover:border-amber-500/40 hover:text-amber-300"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </header>
        <main className="px-4 py-6 pb-28 md:pb-10">
          {!isApiBaseUrlConfigured() ? (
            <p className="mb-4 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-100">
              Falta <strong>VITE_API_BASE_URL</strong>. Inventario, ventas y márgenes requieren el
              backend configurado.
            </p>
          ) : null}
          <Outlet />
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
