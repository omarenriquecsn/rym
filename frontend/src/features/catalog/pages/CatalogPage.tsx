import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../../../components/brand/BrandLogo';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import { mapApiProductPublic } from '../../../lib/mapApiProduct';
import { fetchProductsPublic } from '../../../lib/productsApi';
import type { Product } from '../../../types';

/**
 * Catálogo público de repuestos; no requiere autenticación (`GET /products/public`).
 */

export function CatalogPage(): React.ReactElement {

  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState(''); 
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1); // 💡 Corregido: inicializar con 1, no con la función Number
  const [totalItems, setTotalItems] = useState(0); // 💡 Añadido para mostrar el conteo real global
  const itemsPerPage = 21;

  // Al cambiar el término de búsqueda, reiniciamos siempre a la página 1 de forma segura
  // onChange={(e) => {
  //   setSearchTerm(e.target.value);
  //   setCurrentPage(1);
  // }}

  useEffect(() => {
    if (!isApiBaseUrlConfigured()) {
      setProducts([]);
      setLoading(false);
      setError('Configura VITE_API_BASE_URL para cargar el catálogo desde el servidor.');
      return;
    }
    
    let cancelled = false;
    
    void (async (): Promise<void> => {
      setLoading(true);
      setError(null);
      try {
        // La búsqueda ya viaja al backend aquí, garantizando que busque en TODOS los productos
        const rows = await fetchProductsPublic(currentPage, itemsPerPage, searchTerm.trim());
        
        if (!cancelled) {
          setProducts(rows.items.map(mapApiProductPublic));
          setTotalPages(rows.totalPages || 1);
          setTotalItems(rows.total || rows.items.length); // Guardamos el total global real de la base de datos
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo.');
          setProducts([]);
          setTotalPages(1);
          setTotalItems(0);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm]); // ⚡ Cada vez que escribes o cambias de página, consulta limpia al backend

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100">
      <header className="mx-auto mb-8 flex max-w-5xl flex-col gap-4 border-b border-slate-800/80 pb-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
          <BrandLogo size="lg" />
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-amber-500">Catálogo</p>
            <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Repuestos disponibles
            </h1>
            <p className="text-sm text-slate-400">
              Vista de consulta rápida para clientes en taller.
            </p>
          </div>
        </div>
        <Link
          to="/login"
          className="inline-flex items-center justify-center rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-400"
        >
          Acceder al panel
        </Link>
      </header>

      {/* --- SECCIÓN DE FILTROS --- */}
      <section className="mx-auto mb-6 max-w-5xl">
        <div className="relative">
          <input
            type="text"
            placeholder="Buscar por repuesto o código SKU... (Ej: Correa, 24451895)"
            value={searchTerm}
            // 💡 Resetea la página a 1 para evitar quedar atrapado en una página inexistente al filtrar
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 pl-11 text-sm text-slate-100 placeholder-slate-500 outline-none ring-amber-500/30 transition focus:border-amber-500 focus:ring-4"
          />
          {/* Icono de Lupa Estilizado */}
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-slate-500">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="m21-21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
            </svg>
          </div>
          {/* Botón para limpiar búsqueda */}
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm('');
                setCurrentPage(1);
              }}
              className="absolute inset-y-0 right-0 flex items-center pr-4 text-xs text-slate-400 hover:text-amber-400"
            >
              Limpiar
            </button>
          )}
        </div>
      </section>

      {error ? (
        <p className="mx-auto max-w-5xl rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100">
          {error}
        </p>
      ) : null}
      
      {loading ? (
        <p className="mx-auto max-w-5xl text-sm text-slate-500 mb-4">Cargando catálogo…</p>
      ) : null}

      {/* 💡 Modificado: Ahora evaluamos directamente los productos que devolvió la API */}
      {!loading && products.length === 0 && !error ? (
        <div className="mx-auto max-w-5xl rounded-xl border border-dashed border-slate-800 p-8 text-center text-slate-500">
          No se encontraron repuestos que coincidan con "{searchTerm}".
        </div>
      ) : null}

      {/* 💡 Usamos 'products' directamente ya que el backend se encarga de filtrar */}
      <section className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((product) => (
          <article
            key={product.id}
            className="flex flex-col overflow-hidden rounded-bento border border-slate-800/80 bg-slate-900/50 shadow-glass backdrop-blur-md"
          >
            {product.imageUrl ? (
              <div className="aspect-square w-full border-b border-slate-800/80 bg-slate-950/40">
                <img
                  src={product.imageUrl}
                  alt={`Foto ${product.name}`}
                  className="h-full w-full object-contain p-3"
                  loading="lazy"
                />
              </div>
            ) : (
              <div className="flex aspect-square w-full items-center justify-center border-b border-dashed border-slate-700/80 bg-slate-950/30 text-xs text-slate-500">
                Sin foto
              </div>
            )}
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs uppercase tracking-wide text-slate-500">{product.sku}</p>
                  <h2 className="text-lg font-semibold text-slate-50">{product.name}</h2>
                </div>
                <span className="shrink-0 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300">
                  {product.vehicleBrand}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm text-slate-300">
                <div>
                  <dt className="text-xs text-slate-500">Marca repuesto</dt>
                  <dd className="font-medium text-slate-100">{product.sparePartBrand}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Precio</dt>
                  <dd className="font-medium text-slate-100">
                    {product.price?.toFixed(2)} {product.currency}
                  </dd>
                </div>
              </dl>
            </div>
          </article>
        ))}
      </section>

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="mx-auto max-w-5xl mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-800 pt-4 text-sm text-slate-400">
          <div>
            Mostrando página{" "}
            <span className="font-semibold text-slate-200">{currentPage}</span>{" "}
            de{" "}
            <span className="font-semibold text-slate-200">{totalPages}</span> (
            <span className="font-semibold text-slate-200">{totalItems}</span> productos en total)
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCurrentPage((prev) => Math.max(prev - 1, 1));
              }}
              disabled={currentPage === 1 || loading}
              className="px-3 py-1.5 rounded bg-slate-800 text-slate-200 font-medium transition-colors hover:bg-slate-700 active:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-slate-800"
            >
              Anterior
            </button>

            <button
              type="button"
              onClick={() =>
                setCurrentPage((prev) => Math.min(prev + 1, totalPages))
              }
              disabled={currentPage === totalPages || products.length === 0 || loading}
              className="px-3 py-1.5 rounded bg-slate-800 text-slate-200 font-medium transition-colors hover:bg-slate-700 active:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-slate-800"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </main>
  );
} 