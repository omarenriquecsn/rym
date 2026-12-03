import React from 'react';
import type { LucideIcon } from 'lucide-react';
import { BrandLogo } from '../../../components/brand/BrandLogo';

export interface AuthScreenLayoutProps {
  icon?: LucideIcon;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  showBrandLogo?: boolean;
}

export function AuthScreenLayout(props: AuthScreenLayoutProps): React.ReactElement {
  const { icon: Icon, title, subtitle, children, footer, showBrandLogo } = props;
  return (
    <main className="flex min-h-screen flex-col justify-center bg-slate-950 px-4 py-10 text-slate-100">
      <section className="mx-auto w-full max-w-md rounded-bento border border-slate-800/80 bg-slate-900/50 p-6 shadow-glass backdrop-blur-md">
        {showBrandLogo ? (
          <div className="mb-6 flex flex-col items-center text-center">
            <BrandLogo size="hero" />
            <h1 className="sr-only">{title}</h1>
            <p className="mt-3 text-sm text-slate-400">{subtitle}</p>
          </div>
        ) : (
          <div className="mb-6 flex items-center gap-3">
            {Icon ? (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <Icon className="h-6 w-6" aria-hidden />
              </div>
            ) : null}
            <div>
              <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
              <p className="text-sm text-slate-400">{subtitle}</p>
            </div>
          </div>
        )}
        {children}
        {footer ? <div className="mt-4">{footer}</div> : null}
      </section>
    </main>
  );
}
