import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

/**
 * Opción mostrada en el selector con búsqueda por texto.
 */
export interface SearchableSelectOption {
  /** Valor enviado a `onChange` al elegir la fila. */
  value: string;
  /** Texto visible y usado para filtrar coincidencias. */
  label: string;
}

/**
 * Props del selector con filtrado por escritura (combobox ligero).
 */
export interface SearchableSelectProps {
  /** Texto de la etiqueta accesible encima del campo. */
  label: string;
  /** Valor seleccionado; cadena vacía cuando no hay selección. */
  value: string;
  /** Emite el nuevo valor al elegir una opción o al limpiar. */
  onChange: (nextValue: string) => void;
  /** Opciones disponibles (sin incluir la fila de limpiar). */
  options: readonly SearchableSelectOption[];
  /** Fila para vaciar la selección; solo se muestra si hay `value` distinto de vacío. */
  clearLabel?: string;
  /** Texto del `input` cuando no hay foco y no hay valor. */
  placeholder?: string;
  /** Máximo de filas mostradas antes de scroll interno. */
  maxVisibleRows?: number;
  /**
   * Si es `true`, al enfocar el campo la búsqueda arranca vacía (útil en ventas para no tener que borrar el texto del ítem ya elegido).
   * Por defecto `false`: al enfocar se copia la etiqueta actual para refinar el filtro.
   */
  resetQueryOnFocus?: boolean;

  // ... todas las props que ya tiene
  onQueryChange?: (query: string) => void;
}

function labelForValue(
  options: readonly SearchableSelectOption[],
  selected: string,
): string {
  if (selected.length === 0) {
    return "";
  }
  const found = options.find((option) => option.value === selected);
  return found?.label ?? selected;
}

/**
 * Filtra y ordena opciones: prioriza prefijo, luego subcadena; también busca en `value`.
 *
 * @param query - Texto que escribe el usuario.
 * @param options - Catálogo completo.
 */
function filterAndSortOptions(
  query: string,
  options: readonly SearchableSelectOption[],
): SearchableSelectOption[] {
  const normalized = query.trim().toLowerCase();
  if (normalized.length === 0) {
    return [...options].sort((a, b) =>
      a.label.localeCompare(b.label, "es", { sensitivity: "base" }),
    );
  }
  const scored = options
    .map((option) => {
      const labelLower = option.label.toLowerCase();
      const valueLower = option.value.toLowerCase();
      const inLabel = labelLower.includes(normalized);
      const inValue = valueLower.includes(normalized);
      if (!inLabel && !inValue) {
        return null;
      }
      const primary = labelLower.startsWith(normalized)
        ? 0
        : labelLower.includes(normalized)
          ? 1
          : 2;
      const index =
        labelLower.indexOf(normalized) >= 0
          ? labelLower.indexOf(normalized)
          : valueLower.indexOf(normalized);
      return { option, primary, index };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .sort((a, b) => {
      if (a.primary !== b.primary) {
        return a.primary - b.primary;
      }
      if (a.index !== b.index) {
        return a.index - b.index;
      }
      return a.option.label.localeCompare(b.option.label, "es", {
        sensitivity: "base",
      });
    });
  return scored.map((row) => row.option);
}

/**
 * Selector híbrido: escribe para acotar la lista y elige con clic (mobile-first).
 */
export function SearchableSelect(
  props: SearchableSelectProps,
): React.ReactElement {
  const {
    label,
    value,
    onChange,
    options,
    clearLabel,
    placeholder = "Escribe para buscar…",
    maxVisibleRows = 8,
    resetQueryOnFocus = false,
    onQueryChange,
  } = props;

  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const blurCloseTimerRef = useRef<number | undefined>(undefined);
  const [isFocused, setIsFocused] = useState(false);
  const [query, setQuery] = useState("");

  const selectedLabel = useMemo(
    () => labelForValue(options, value),
    [options, value],
  );

  const inputValue = isFocused ? query : selectedLabel;
  const filtered = useMemo(
    () => filterAndSortOptions(isFocused ? query : "", options),
    [isFocused, query, options],
  );

  const maxHeightClass =
    maxVisibleRows <= 6
      ? "max-h-40"
      : maxVisibleRows <= 10
        ? "max-h-52"
        : "max-h-64";

  const cancelScheduledClose = (): void => {
    if (blurCloseTimerRef.current !== undefined) {
      window.clearTimeout(blurCloseTimerRef.current);
      blurCloseTimerRef.current = undefined;
    }
  };

  const scheduleClose = (): void => {
    cancelScheduledClose();
    blurCloseTimerRef.current = window.setTimeout(() => {
      setIsFocused(false);
      setQuery("");
      blurCloseTimerRef.current = undefined;
    }, 150);
  };

  useEffect(() => () => cancelScheduledClose(), []);

 const handleFocus = (): void => {
  cancelScheduledClose();
  setIsFocused(true);
  const nextQuery = resetQueryOnFocus ? '' : selectedLabel;
  setQuery(nextQuery);
  
  // Avisamos a la API si el foco limpia el buscador
  if (onQueryChange) onQueryChange(nextQuery);
}

  const handleBlur = (): void => {
    scheduleClose();
  };

  const pickValue = (next: string): void => {
    cancelScheduledClose();
    onChange(next);
    setIsFocused(false);
    setQuery("");

    if (onQueryChange) onQueryChange(next);
  };

  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-slate-200" id={`${baseId}-label`}>
        {label}
      </span>
      <div className="relative">
        <input
          id={`${baseId}-input`}
          type="text"
          role="combobox"
          aria-expanded={isFocused}
          aria-controls={listboxId}
          aria-labelledby={`${baseId}-label`}
          aria-autocomplete="list"
          autoComplete="off"
          placeholder={placeholder}
          value={inputValue}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(event) => {
            const nextValue = event.target.value; // 1. Capturamos el texto
            cancelScheduledClose();
            setQuery(nextValue);
            if (!isFocused) {
              setIsFocused(true);
            }
            if (onQueryChange) {
              onQueryChange(nextValue);
            }
          }}
          className="w-full rounded-lg border border-slate-800 bg-slate-950/60 py-2 pl-3 pr-9 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
        />
        <ChevronDown
          className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          aria-hidden
        />
      </div>
      {isFocused ? (
        <ul
          id={listboxId}
          role="listbox"
          className={`mt-1 overflow-y-auto rounded-lg border border-slate-800 bg-slate-950/95 ${maxHeightClass} shadow-inner`}
        >
          {clearLabel && value.length > 0 ? (
            <li role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={false}
                className="flex w-full items-center px-3 py-2 text-left text-sm text-slate-400 hover:bg-slate-900 hover:text-amber-300"
                onMouseDown={(event) => {
                  event.preventDefault();
                  pickValue("");
                }}
              >
                {clearLabel}
              </button>
            </li>
          ) : null}
          {filtered.length === 0 ? (
            <li className="px-3 py-2 text-sm text-slate-500">
              Sin coincidencias
            </li>
          ) : (
            filtered.map((option) => (
              <li key={option.value} role="presentation">
                <button
                  type="button"
                  role="option"
                  aria-selected={option.value === value}
                  className={`flex w-full items-center px-3 py-2 text-left text-sm hover:bg-slate-900 ${
                    option.value === value
                      ? "bg-amber-500/10 text-amber-200"
                      : "text-slate-200"
                  }`}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    pickValue(option.value);
                  }}
                >
                  {option.label}
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
