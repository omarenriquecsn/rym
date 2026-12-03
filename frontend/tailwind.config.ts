import type { Config } from 'tailwindcss';

/**
 * Configuracion de Tailwind con paleta industrial moderna.
 */
const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        industrial: {
          /** Equivalente visual a `slate-950` para fondos profundos. */
          bg: '#020617',
          /** Panel translúcido tipo tarjeta (`slate-900` al 50%). */
          panel: 'rgb(15 23 42 / 0.5)',
          border: '#1e293b',
          /** Acento principal alineado con `amber-500`. */
          accent: '#f59e0b',
          accentSoft: '#fbbf24',
          success: '#34d399',
          warning: '#f59e0b',
          danger: '#ef4444',
          info: '#38bdf8',
        },
      },
      boxShadow: {
        glass: '0 18px 45px rgba(2, 6, 23, 0.55)',
      },
      backdropBlur: {
        xs: '2px',
      },
      borderRadius: {
        bento: '1.25rem',
      },
    },
  },
  plugins: [],
};

export default config;
