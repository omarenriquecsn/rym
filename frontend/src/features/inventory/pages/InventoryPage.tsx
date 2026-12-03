import React, { useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import {
  Copy,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { BottomSheet } from "../../../components/ui/BottomSheet";
import { collectStockAlerts } from "../../../lib/collectStockAlerts";
import { InventoryAlertsBanner } from "../components/InventoryAlertsBanner";
import { ProductForm } from "../components/ProductForm";
import { useInventoryProducts } from "../hooks/useInventoryProducts";
import type { Product } from "../../../types";
import {
  createProductFromDraft,
  duplicateProductToDraft,
  emptyProductDraft,
  mergeDraftIntoProduct,
  productToDraft,
  validateProductDraft,
  type ProductDraft,
} from "../utils/productDraft";
import { isApiBaseUrlConfigured } from "../../../lib/apiBaseUrl";
import {
  fetchSuppliers,
  suppliersToSelectOptions,
} from "../../../lib/suppliersApi";

/**
 * Filtra por texto libre en SKU, nombre, categoría, código de barras y ubicación.
 */
function applySearchQuery(
  products: readonly Product[],
  query: string,
): Product[] {
  const q = query.trim().toLowerCase();
  if (q.length === 0) {
    return [...products];
  }
  return products.filter((product) => {
    return (
      product.sku.toLowerCase().includes(q) ||
      product.name.toLowerCase().includes(q) ||
      product.category.toLowerCase().includes(q) ||
      (product.barcode?.toLowerCase().includes(q) ?? false) ||
      (product.ubicacion?.toLowerCase().includes(q) ?? false)
    );
  });
}

function urgencyClasses(urgency: Product["stockUrgency"]): string {
  if (urgency === "out") {
    return "bg-red-500/15 text-red-300 ring-1 ring-red-500/30";
  }
  if (urgency === "critical") {
    return "bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/30";
  }
  return "bg-emerald-500/10 text-emerald-200 ring-1 ring-emerald-500/25";
}

function supplierLabel(
  providerId: string,
  options: readonly { value: string; label: string }[],
): string {
  if (providerId.length === 0) {
    return "—";
  }
  return (
    options.find((option) => option.value === providerId)?.label ?? providerId
  );
}

function urgencyLabel(urgency: Product["stockUrgency"]): string {
  if (urgency === "out") {
    return "Agotado";
  }
  if (urgency === "critical") {
    return "Bajo mín.";
  }
  return "OK";
}

function apiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const body = error.response?.data as { message?: string } | undefined;
    if (body?.message && typeof body.message === "string") {
      return body.message;
    }
    return error.message;
  }
  return error instanceof Error ? error.message : "Error inesperado";
}

export function InventoryPage(): React.ReactElement {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [searchQuery, setSearchQuery] = useState("");
  const {
    products,
    loading,
    error: loadError,
    addProduct,
    updateProduct,
    removeProduct,
    totalItems,
    totalPages,
  } = useInventoryProducts({
    page: currentPage,
    pageSize: itemsPerPage,
    search: searchQuery,
  });
  
  const [supplierOptions, setSupplierOptions] = useState<
    { value: string; label: string }[]
  >([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [draft, setDraft] = useState<ProductDraft>(() => emptyProductDraft());
  const [formError, setFormError] = useState<string | null>(null);
  const [duplicateSource, setDuplicateSource] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!isApiBaseUrlConfigured()) {
      return;
    }
    let cancelled = false;
    void (async (): Promise<void> => {
      try {
        const rows = await fetchSuppliers();
        if (!cancelled) {
          setSupplierOptions(suppliersToSelectOptions(rows));
        }
      } catch {
        if (!cancelled) {
          setSupplierOptions([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const alerts = useMemo(() => collectStockAlerts(products), [products]);

  // Procesar únicamente el filtro por texto en base a lo retornado por la paginación del hook/API
  const filtered = useMemo(() => {
    return applySearchQuery(products, searchQuery);
  }, [products, searchQuery]);

  const openCreate = (): void => {
    setEditingProduct(null);
    setDuplicateSource(null);
    setDraft(emptyProductDraft());
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (product: Product): void => {
    setEditingProduct(product);
    setDuplicateSource(null);
    setDraft(productToDraft(product));
    setFormError(null);
    setFormOpen(true);
  };

  const openDuplicate = (product: Product): void => {
    setEditingProduct(null);
    setDuplicateSource(product);
    setDraft(duplicateProductToDraft(product));
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = (): void => {
    setFormOpen(false);
    setFormError(null);
    setDuplicateSource(null);
  };

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const handleSubmitForm = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void (async (): Promise<void> => {
      const err = validateProductDraft(
        draft,
        products,
        editingProduct?.id ?? null,
      );
      if (err) {
        setFormError(err);
        return;
      }
      setFormError(null);
      try {
        if (editingProduct) {
          await updateProduct(mergeDraftIntoProduct(editingProduct, draft));
        } else {
          const id =
            typeof crypto !== "undefined" &&
            typeof crypto.randomUUID === "function"
              ? crypto.randomUUID()
              : `p-${Date.now()}`;
          await addProduct(createProductFromDraft(draft, id));
        }
        closeForm();
      } catch (e) {
        setFormError(apiErrorMessage(e));
      }
    })();
  };

  const confirmDelete = (): void => {
    void (async (): Promise<void> => {
      if (!deleteTarget) {
        return;
      }
      setDeleteError(null);
      try {
        await removeProduct(deleteTarget.id);
        setDeleteTarget(null);
      } catch (e) {
        setDeleteError(apiErrorMessage(e));
      }
    })();
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-amber-500">
            Inventario
          </p>
          <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Repuestos en bodega
          </h1>
          <p className="text-sm text-slate-400">Alertas de stock y búsqueda global.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400 min-[400px]:flex-none"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Nuevo repuesto
          </button>
        </div>
      </header>

      {loadError ? (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {loadError}
        </p>
      ) : null}
      {loading ? (
        <p className="text-sm text-slate-500">Cargando inventario…</p>
      ) : null}

      <InventoryAlertsBanner alerts={alerts} />

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
          aria-hidden
        />
        <input
          type="search"
          placeholder="Buscar por SKU, nombre, categoría o ubicación…"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
          className="w-full rounded-bento border border-slate-800/80 bg-slate-900/50 py-2.5 pl-10 pr-3 text-sm text-slate-100 shadow-glass outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
          aria-label="Buscar en inventario"
        />
      </div>

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 shadow-glass backdrop-blur-md">
        <div className="flex flex-col gap-1 border-b border-slate-800/80 px-4 py-3 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <span>
            {filtered.length} resultado{filtered.length === 1 ? "" : "s"}
          </span>
          <span className="text-xs text-slate-500">
            {totalItems || 0} SKU en total
          </span>
        </div>
        <ul className="divide-y divide-slate-800/80">
          {filtered.map((product) => (
            <li key={product.id} className="px-4 py-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {product.imageUrl ? (
                    <img
                      src={product.imageUrl}
                      alt={`Foto ${product.name}`}
                      className="h-12 w-12 shrink-0 rounded-lg border border-slate-800/80 object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-12 w-12 shrink-0 rounded-lg border border-dashed border-slate-700/80 bg-slate-950/30" />
                  )}
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-wide text-slate-500">
                      {product.sku}
                    </p>
                    <p className="truncate text-base font-semibold text-slate-50">
                      {product.name}
                    </p>
                    {product.ubicacion ? (
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-amber-200/90">
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                        <span className="truncate">{product.ubicacion}</span>
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-slate-400 flex flex-wrap gap-x-1.5 items-center">
                      <span>{product.vehicleBrand}</span>
                      <span>·</span>
                      <span>{product.sparePartBrand}</span>
                      <span>·</span>
                      <span>
                        Prov:{" "}
                        {supplierLabel(product.providerId, supplierOptions)}
                      </span>
                      <span>·</span>
                      <span className="text-emerald-400">
                        Venta: {product.price}$
                      </span>
                      <span>·</span>
                      <span className="text-slate-500">
                        Costo: {product.cost}$
                      </span>
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${urgencyClasses(product.stockUrgency)}`}
                  >
                    {urgencyLabel(product.stockUrgency)} · {product.stock}
                  </span>
                  <button
                    type="button"
                    onClick={() => openDuplicate(product)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-500/40 hover:text-sky-300"
                    title="Crear copia con los mismos datos"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden />
                    Duplicar
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(product)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-500/40 hover:text-amber-300"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(product)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 px-2.5 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    Eliminar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {filtered.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-slate-500">
            No hay coincidencias. Ajusta la búsqueda.
          </p>
        ) : null}
      </section>

      <BottomSheet
        wide
        open={formOpen}
        onClose={closeForm}
        title={
          editingProduct
            ? "Editar repuesto"
            : duplicateSource
              ? "Duplicar repuesto"
              : "Nuevo repuesto"
        }
      >
        {duplicateSource ? (
          <p className="mb-4 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-sm text-sky-100">
            Copia de{" "}
            <strong className="text-white">{duplicateSource.sku}</strong>.
            Ajusta SKU, proveedor, código de barras u otros campos que cambien;
            el stock inicia en 0.
          </p>
        ) : null}
        <ProductForm
          draft={draft}
          onChange={setDraft}
          supplierOptions={supplierOptions}
          submitLabel={
            editingProduct
              ? "Guardar cambios"
              : duplicateSource
                ? "Registrar copia"
                : "Registrar repuesto"
          }
          errorMessage={formError}
          onSubmit={handleSubmitForm}
          onCancel={closeForm}
        />
      </BottomSheet>

      <BottomSheet
        open={deleteTarget !== null}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        title="Eliminar repuesto"
      >
        {deleteTarget ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-300">
              ¿Eliminar{" "}
              <span className="font-semibold text-white">
                {deleteTarget.sku}
              </span>{" "}
              — {deleteTarget.name}? Esta acción no se puede deshacer.
            </p>
            {deleteError ? (
              <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
                {deleteError}
              </p>
            ) : null}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-500"
              >
                Eliminar
              </button>
            </div>
          </div>
        ) : null}
      </BottomSheet>

      {totalPages > 1 && (
        <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-700 pt-4 text-sm text-slate-400">
          <div>
            Mostrando página{" "}
            <span className="font-semibold text-slate-200">{currentPage}</span>{" "}
            de{" "}
            <span className="font-semibold text-slate-200">{totalPages}</span> (
            {filtered.length} productos en total)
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
              disabled={
                currentPage === totalPages ||
                filtered.length === 0 ||
                loading
              }
              className="px-3 py-1.5 rounded bg-slate-800 text-slate-200 font-medium transition-colors hover:bg-slate-700 active:bg-slate-600 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-slate-800"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
}