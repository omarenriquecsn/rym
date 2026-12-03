import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Props del panel tipo “bottom sheet” para formularios en móvil.
 */
export interface BottomSheetProps {
  /** Controla la visibilidad del panel. */
  open: boolean;
  /** Callback al solicitar cierre (backdrop, botón o tecla). */
  onClose: () => void;
  /** Título accesible y visible en la cabecera. */
  title: string;
  /** Contenido principal (formulario, lista corta, etc.). */
  children: React.ReactNode;
  /** Panel más ancho en escritorio (formularios extensos). */
  wide?: boolean;
}

/**
 * Contenedor deslizante desde la parte inferior; pensado para formularios en pantallas pequeñas.
 */
export function BottomSheet(props: BottomSheetProps): React.ReactElement | null {
  const { open, onClose, title, children, wide = false } = props;

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6">
      <button
        type="button"
        aria-label="Cerrar panel"
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="bottom-sheet-title"
        className={`relative w-full rounded-t-2xl border border-slate-800/80 bg-slate-900/80 p-4 shadow-glass backdrop-blur-lg md:rounded-2xl ${wide ? 'max-w-2xl' : 'max-w-lg'}`}
      >
        <header className="mb-3 flex items-center justify-between gap-3">
          <h2 id="bottom-sheet-title" className="text-base font-semibold text-slate-50">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-800 text-slate-300 hover:text-amber-300"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </header>
        <div className="max-h-[70vh] overflow-y-auto pr-1">{children}</div>
      </section>
    </div>
  );
}
