import React from 'react';
import { Link } from 'react-router-dom';

const LOGO_SRC = '/brand/logo-rym-emporio-parts.png';

const SIZE_CLASS = {
  sm: 'h-9 w-auto max-w-[140px]',
  md: 'h-14 w-auto max-w-[200px]',
  lg: 'h-20 w-auto max-w-[280px]',
  hero: 'h-auto w-full max-w-[320px]',
} as const;

export type BrandLogoSize = keyof typeof SIZE_CLASS;

export interface BrandLogoProps {
  size?: BrandLogoSize;
  className?: string;
  /** Si se indica, el logo enlaza a esa ruta interna. */
  to?: string;
}

/**
 * Logotipo RYM Emporio Parts (archivo en `public/brand/`).
 */
export function BrandLogo(props: BrandLogoProps): React.ReactElement {
  const { size = 'md', className = '', to } = props;
  const img = (
    <img
      src={LOGO_SRC}
      alt="RYM Emporio Parts"
      className={`object-contain ${SIZE_CLASS[size]} ${className}`.trim()}
      width={320}
      height={120}
      decoding="async"
    />
  );

  if (to) {
    return (
      <Link to={to} className="inline-block shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/60 rounded-lg">
        {img}
      </Link>
    );
  }

  return img;
}
