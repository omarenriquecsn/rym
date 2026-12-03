/**
 * Indica si el SPA está configurado para hablar con el backend.
 * Inventario, ventas y márgenes requieren siempre `VITE_API_BASE_URL`.
 */
export function isApiBaseUrlConfigured(): boolean {
  const raw = import.meta.env.VITE_API_BASE_URL;
  return typeof raw === 'string' && raw.trim().length > 0;
}
