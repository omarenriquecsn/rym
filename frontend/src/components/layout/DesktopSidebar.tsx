import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../features/auth';
import { BrandLogo } from '../brand/BrandLogo';
import { APP_NAV_ITEMS } from './navigation';

/**
 * Barra lateral fija para escritorio con accesos rápidos y cierre de sesión.
 */
export function DesktopSidebar(): React.ReactElement {
  const { logout, user } = useAuth();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-800/80 bg-slate-950/90 px-4 py-6 backdrop-blur-lg md:flex">
      <div className="mb-8 px-1">
        <BrandLogo to="/dashboard" size="md" />
        <p className="mt-2 text-xs text-slate-500">Panel de operaciones</p>
      </div>
      <nav className="flex flex-1 flex-col gap-1">
        {APP_NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              [
                'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition',
                isActive
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'text-slate-300 hover:bg-slate-900/60 hover:text-white',
              ].join(' ')
            }
          >
            <item.icon className="h-4 w-4" aria-hidden />
            {item.label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-3 border-t border-slate-800/80 pt-4">
        <Link
          to="/account"
          className="block rounded-xl bg-slate-900/50 px-3 py-2 text-xs text-slate-400 transition hover:bg-slate-900 hover:text-amber-200"
        >
          <p className="font-semibold text-slate-100">{user?.fullName}</p>
          <p className="truncate">{user?.email}</p>
          <p className="mt-1 text-[10px] uppercase tracking-wide text-amber-500/90">
            Cambiar contraseña
          </p>
        </Link>
        <button
          type="button"
          onClick={logout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-amber-500/40 hover:text-amber-300"
        >
          <LogOut className="h-4 w-4" aria-hidden />
          Salir
        </button>
      </div>
    </aside>
  );
}
