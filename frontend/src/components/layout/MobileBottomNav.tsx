import React from 'react';
import { NavLink } from 'react-router-dom';
import { APP_NAV_ITEMS } from './navigation';

/**
 * Navegación inferior tipo “bento” optimizada para uso en taller con una mano.
 */
export function MobileBottomNav(): React.ReactElement {
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800/80 bg-slate-950/90 px-2 py-2 backdrop-blur-lg md:hidden"
    >
      <ul className="grid grid-cols-5 gap-0.5">
        {APP_NAV_ITEMS.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                [
                  'flex flex-col items-center justify-center gap-0.5 rounded-xl px-0.5 py-2 text-[10px] font-semibold leading-tight',
                  isActive
                    ? 'text-amber-400'
                    : 'text-slate-400 hover:text-slate-100',
                ].join(' ')
              }
            >
              <item.icon className="h-5 w-5" aria-hidden />
              <span>{item.label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
