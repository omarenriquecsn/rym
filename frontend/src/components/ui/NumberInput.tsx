import React, { useState } from 'react';

const INPUT_CLASS =
  'mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2';

export interface NumberInputProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    'type' | 'value' | 'onChange' | 'defaultValue'
  > {
  value: number;
  onChange: (value: number) => void;
  /** Al enfocar, vacía el campo si el valor actual coincide (p. ej. 0 o 1 por defecto). */
  emptyOnFocusValue?: number;
  /** Valor si el usuario deja el campo vacío al salir. Por defecto igual que `emptyOnFocusValue` o 0. */
  fallbackValue?: number;
  /** Entero (`parseInt`) o decimal (`parseFloat`). */
  integer?: boolean;
  className?: string;
}

/**
 * Campo numérico: al enfocar vacía el valor por defecto para escribir sin borrar el 0.
 */
export function NumberInput(props: NumberInputProps): React.ReactElement {
  const {
    value,
    onChange,
    emptyOnFocusValue = 0,
    fallbackValue,
    integer = false,
    className,
    min,
    max,
    onFocus,
    onBlur,
    ...rest
  } = props;

  const resolvedFallback = fallbackValue ?? emptyOnFocusValue ?? 0;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState('');

  const displayValue = editing
    ? text
    : Number.isNaN(value)
      ? ''
      : String(value);

  const commit = (raw: string): void => {
    const trimmed = raw.trim();
    let next: number;
    if (trimmed.length === 0) {
      next = resolvedFallback;
    } else {
      const parsed = integer ? Number.parseInt(trimmed, 10) : Number.parseFloat(trimmed);
      next = Number.isFinite(parsed) ? parsed : resolvedFallback;
    }
    if (typeof min === 'number') {
      next = Math.max(min, next);
    }
    if (typeof max === 'number') {
      next = Math.min(max, next);
    }
    onChange(next);
  };

  return (
    <input
      {...rest}
      type="number"
      min={min}
      max={max}
      className={className ?? INPUT_CLASS}
      value={displayValue}
      onFocus={(event) => {
        setEditing(true);
        const shouldClear = value === emptyOnFocusValue;
        setText(shouldClear ? '' : String(value));
        event.currentTarget.select();
        onFocus?.(event);
      }}
      onChange={(event) => {
        setText(event.target.value);
      }}
      onBlur={(event) => {
        setEditing(false);
        commit(text);
        onBlur?.(event);
      }}
    />
  );
}
