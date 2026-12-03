import React, { useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { Camera, PackagePlus, Search } from 'lucide-react';
import { BarcodeScannerSheet } from '../../../components/ui/BarcodeScannerSheet';
import { BottomSheet } from '../../../components/ui/BottomSheet';
import { NumberInput } from '../../../components/ui/NumberInput';
import { ProductForm } from '../../inventory/components/ProductForm';
import {
  createProductFromDraft,
  emptyProductDraft,
  validateProductDraft,
  type ProductDraft,
} from '../../inventory/utils/productDraft';
import { useSyncedInventoryProducts } from '../../../lib/useSyncedInventoryProducts';
import type { Product } from '../../../types';
import { applyPurchaseToProduct } from '../utils/applyPurchase';
import { openBarcodeScannerFlow } from '../../../lib/camera';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import { resolveProductByBarcode } from '../../../lib/resolveProductByBarcode';
import {
  formatMoneyForApi,
  mapApiProductFull,
  productToCreateApiBody,
} from '../../../lib/mapApiProduct';
import { patchProduct, postProduct } from '../../../lib/productsApi';
import { INVENTORY_UPDATED_EVENT } from '../../inventory/services/inventoryStorage';
import { fetchSuppliers, suppliersToSelectOptions } from '../../../lib/suppliersApi';

function apiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const body = error.response?.data as { message?: string } | undefined;
    if (body?.message && typeof body.message === 'string') {
      return body.message;
    }
    return error.message;
  }
  return error instanceof Error ? error.message : 'Error al guardar';
}

function matchesSearch(product: Product, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (q.length === 0) {
    return false;
  }
  return (
    product.sku.toLowerCase().includes(q) ||
    product.name.toLowerCase().includes(q) ||
    (product.barcode?.toLowerCase().includes(q) ?? false)
  );
}

/**
 * Registro de compras: suma stock y costo medio vía API o inventario local.
 */
export function PurchasesPage(): React.ReactElement {
  const [search, setSearch] = useState('');
  const products = useSyncedInventoryProducts(search);
  const [selected, setSelected] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [unitCost, setUnitCost] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [registerOpen, setRegisterOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(() => emptyProductDraft());
  const [formError, setFormError] = useState<string | null>(null);
  const [scanOpen, setScanOpen] = useState(false);
  const [scanPreflightError, setScanPreflightError] = useState<string | null>(null);
  const [supplierOptions, setSupplierOptions] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    if (!isApiBaseUrlConfigured()) {
      setSupplierOptions([]);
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

  const matches = useMemo(() => {
    if (search.trim().length === 0) {
      return [] as Product[];
    }
    return products.filter((p) => matchesSearch(p, search)).slice(0, 12);
  }, [products, search]);

  const openRegisterFromSearch = (): void => {
    const base = emptyProductDraft();
    const guessSku = search.trim();
    setDraft({
      ...base,
      sku: guessSku.length > 0 ? guessSku : base.sku,
      name: guessSku.length > 0 ? `Repuesto ${guessSku}` : base.name,
    });
    setFormError(null);
    setRegisterOpen(true);
  };

  const submitPurchase = (): void => {
    setError(null);
    setMessage(null);
    if (!selected) {
      setError('Selecciona un producto de la lista.');
      return;
    }
    if (quantity < 1 || unitCost < 0) {
      setError('Cantidad y costo deben ser válidos.');
      return;
    }
    void (async (): Promise<void> => {
      try {
        if (!isApiBaseUrlConfigured()) {
          setError('Configura VITE_API_BASE_URL para registrar compras.');
          return;
        }
        const updated = applyPurchaseToProduct(selected, quantity, unitCost);
        await patchProduct(selected.id, {
          stock: updated.stock,
          precio_compra: formatMoneyForApi(updated.cost),
        });
        window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
        setMessage(
          `Ingresadas ${quantity} uds. de ${selected.sku}. Nuevo stock y costo medio actualizados.`,
        );
        setSelected(null);
        setSearch('');
        setQuantity(1);
        setUnitCost(0);
      } catch (e) {
        setError(apiErrorMessage(e));
      }
    })();
  };

  const submitNewProduct = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const err = validateProductDraft(draft, products, null);
    if (err) {
      setFormError(err);
      return;
    }
    void (async (): Promise<void> => {
      try {
        const id =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `p-${Date.now()}`;
        if (!isApiBaseUrlConfigured()) {
          setFormError('Configura VITE_API_BASE_URL para registrar productos.');
          return;
        }
        const created = createProductFromDraft(draft, id);
        const row = await postProduct(productToCreateApiBody(created));
        const mapped = mapApiProductFull(row);
        window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
        setRegisterOpen(false);
        setDraft(emptyProductDraft());
        setSelected(mapped);
        setSearch(mapped.sku);
        setMessage(
          'Producto registrado. Ajusta cantidad y costo de compra y confirma el ingreso.',
        );
        setFormError(null);
      } catch (e) {
        setFormError(apiErrorMessage(e));
      }
    })();
  };

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-amber-500">Compras</p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Ingreso de mercancía</h1>
        <p className="text-sm text-slate-400">
          Busca por SKU, nombre o código de barras. Si existe, suma stock y recalcula costo medio. Si
          no, puedes registrarlo (API si está configurada).
        </p>
      </header>

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <div className="relative mb-4">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden
          />
          <input
            type="search"
            className="w-full rounded-lg border border-slate-800 bg-slate-950/60 py-2.5 pl-10 pr-3 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
            placeholder="Buscar repuesto…"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setSelected(null);
            }}
            aria-label="Buscar producto para compra"
          />
        </div>
        <button
          type="button"
          onClick={() => void openBarcodeScannerFlow(setScanOpen, setScanPreflightError)}
          className="mb-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-2.5 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 sm:w-auto"
        >
          <Camera className="h-4 w-4" aria-hidden />
          Escanear código de barras
        </button>

        {matches.length > 0 ? (
          <ul className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-slate-800/80 bg-slate-950/40 p-2">
            {matches.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    setSelected(p);
                    setUnitCost(p.cost);
                    setError(null);
                  }}
                  className={`flex w-full flex-col rounded-lg px-3 py-2 text-left text-sm transition ${
                    selected?.id === p.id
                      ? 'bg-amber-500/15 text-amber-100'
                      : 'text-slate-200 hover:bg-slate-900'
                  }`}
                >
                  <span className="font-semibold">{p.sku}</span>
                  <span className="text-xs text-slate-400">{p.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : search.trim().length > 0 ? (
          <div className="rounded-lg border border-dashed border-slate-700 bg-slate-950/30 p-4 text-sm text-slate-400">
            <p className="mb-2">No hay coincidencias en inventario.</p>
            <button
              type="button"
              onClick={openRegisterFromSearch}
              className="text-amber-400 underline hover:text-amber-300"
            >
              Producto no registrado — ¿Registrar ahora?
            </button>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Escribe para ver coincidencias.</p>
        )}
      </section>

      {selected ? (
        <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
            <PackagePlus className="h-4 w-4 text-amber-400" aria-hidden />
            Entrada: {selected.sku}
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Stock actual: {selected.stock} · Costo medio actual: {selected.currency}{' '}
            {selected.cost.toFixed(2)}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm text-slate-200">
              Cantidad comprada
              <NumberInput
                min={1}
                integer
                emptyOnFocusValue={1}
                fallbackValue={1}
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
                value={quantity}
                onChange={setQuantity}
              />
            </label>
            <label className="text-sm text-slate-200">
              Costo unitario de esta compra
              <NumberInput
                min={0}
                step="0.01"
                className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100"
                value={unitCost}
                onChange={setUnitCost}
              />
            </label>
          </div>
          <button
            type="button"
            onClick={submitPurchase}
            className="mt-4 rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            Registrar ingreso al inventario
          </button>
        </section>
      ) : null}

      {error ? (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      ) : null}
      {message ? (
        <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
          {message}
        </p>
      ) : null}

      <BottomSheet
        wide
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        title="Registrar repuesto nuevo"
      >
        <ProductForm
          draft={draft}
          onChange={setDraft}
          supplierOptions={supplierOptions}
          submitLabel="Guardar y continuar"
          errorMessage={formError}
          onSubmit={submitNewProduct}
          onCancel={() => setRegisterOpen(false)}
        />
      </BottomSheet>

      <BarcodeScannerSheet
        open={scanOpen}
        preflightError={scanPreflightError}
        onClose={() => {
          setScanOpen(false);
          setScanPreflightError(null);
        }}
        onDecoded={(code) => {
          void (async (): Promise<void> => {
            const resolved = await resolveProductByBarcode(code, products);
            if (!resolved.ok) {
              setError(resolved.message);
              return;
            }
            setSelected(resolved.product);
            setUnitCost(resolved.product.cost);
            setSearch(resolved.product.barcode ?? resolved.product.sku);
            setError(null);
            setMessage(`Producto encontrado: ${resolved.product.sku}`);
          })();
        }}
      />
    </div>
  );
}
