import React, { useCallback, useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ScanBarcode,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import { BarcodeScannerSheet } from "../../../components/ui/BarcodeScannerSheet";
import { NumberInput } from "../../../components/ui/NumberInput";
import { SearchableSelect } from "../../../components/ui/SearchableSelect";
import { openBarcodeScannerFlow } from "../../../lib/camera";
import { isApiBaseUrlConfigured } from "../../../lib/apiBaseUrl";
import { resolveProductByBarcode } from "../../../lib/resolveProductByBarcode";
import { fetchClients, type ApiClientRow } from "../../../lib/clientsApi";
import { formatMoneyForApi } from "../../../lib/mapApiProduct";
import { postSale } from "../../../lib/salesApi";
import { SALES_HISTORY_UPDATED_EVENT } from "../../../lib/salesHistoryStorage";
import { useSyncedInventoryProducts } from "../../../lib/useSyncedInventoryProducts";
import { INVENTORY_UPDATED_EVENT } from "../../inventory/services/inventoryStorage";
import type { SaleCartLine } from "../types/saleCart";
import { saleLineSubtotal } from "../types/saleCart";
import {
  validateCartLineAddition,
  validateLineAgainstStock,
} from "../utils/validateSaleStock";
import { Product } from "../../../types";

function newLine(
  productId: string,
  quantity: number,
  unitPrice: number,
): SaleCartLine {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `line-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return { lineId: id, productId, quantity, unitPrice };
}

function apiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const body = error.response?.data as { message?: string } | undefined;
    if (body?.message && typeof body.message === "string") {
      return body.message;
    }
    return error.message;
  }
  return error instanceof Error ? error.message : "Error al registrar la venta";
}

/**
 * Caja con carrito; cobro contra API o inventario local si no hay backend.
 */
export function SalesPage(): React.ReactElement {
  const [productId, setProductId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [lines, setLines] = useState<SaleCartLine[]>([]);
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [clientId, setClientId] = useState<string>("");
  const [clients, setClients] = useState<ApiClientRow[]>([]);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [scanPreflightError, setScanPreflightError] = useState<string | null>(
    null,
  );
  const [cartProductsMap, setCartProductsMap] = useState<
    Record<string, Product>
  >({});

  const [productSearch, setProductSearch] = useState<string>("");
  const products = useSyncedInventoryProducts(productSearch);
  const [barcodeBusy, setBarcodeBusy] = useState(false);

  const activeProductsLookup = useMemo(() => {
    const map = { ...cartProductsMap };
    products.forEach((p) => {
      map[p.id] = p;
    });
    return map;
  }, [products, cartProductsMap]);

  useEffect(() => {
    if (!isApiBaseUrlConfigured()) {
      setClients([]);
      return;
    }
    let cancelled = false;
    void (async (): Promise<void> => {
      try {
        const rows = await fetchClients();
        if (!cancelled) {
          setClients(rows);
        }
      } catch {
        if (!cancelled) {
          setClients([]);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (products.length === 0) {
      return;
    }
    setProductId((prev) => {
      if (prev.length === 0) {
        return prev;
      }
      return products.some((p) => p.id === prev) ? prev : "";
    });
  }, [products]);

  const selected = useMemo(
    () => products.find((product) => product.id === productId),
    [products, productId],
  );

  const productOptions = useMemo(
    () =>
      products.map((product) => ({
        value: product.id,
        label: `${product.sku} — ${product.name} (stock ${product.stock})`,
      })),
    [products],
  );

  const clientOptions = useMemo(
    () => [
      { value: "", label: "Sin cliente (mostrador)" },
      ...clients.map((c) => ({ value: c.id, label: c.name })),
    ],
    [clients],
  );

  const total = useMemo(
    () => lines.reduce((sum, line) => sum + saleLineSubtotal(line), 0),
    [lines],
  );

  const cartProfit = useMemo(
    () =>
      lines.reduce((sum, line) => {
        const p = activeProductsLookup[line.productId];
        if (!p) {
          return sum;
        }
        return sum + (line.unitPrice - p.cost) * line.quantity;
      }, 0),
    [lines, activeProductsLookup],
  );

  const displayCurrency = useMemo(() => {
    const first = lines[0];
    if (!first) {
      return selected?.currency ?? "USD";
    }
    const p = activeProductsLookup[first.productId];
    return p?.currency ?? "USD";
  }, [lines, activeProductsLookup, selected?.currency]);

  const addProductToCart = useCallback(
    (product: NonNullable<typeof selected>, qty: number): boolean => {
      const check = validateCartLineAddition(product, qty, lines, null);

      if (!check.ok) {
        setAlertMessage(check.message);
        return false;
      }
      setCartProductsMap((prev) => ({
        ...prev,
        [product.id]: product,
      }));
      setLines((prev) => [...prev, newLine(product.id, qty, product.price)]);
      setProductId("");
      setQuantity(1); // <- AÑADE ESTA LÍNEA AQUÍ PARA LIMPIAR LA UX
      setAlertMessage(null);
      return true;
    },
    [lines], // Si usas setQuantity aquí, añade `setQuantity` a las dependencias si lo pide el linter
  );

  const addToCart = useCallback((): void => {
    setSuccessMessage(null);
    if (!selected) {
      setAlertMessage("Selecciona un producto válido.");
      return;
    }
    if (addProductToCart(selected, quantity)) {
      setSuccessMessage(`Añadido: ${selected.sku} × ${quantity}`);
    }
  }, [addProductToCart, quantity, selected]);

  const addByBarcode = useCallback(
    (rawCode: string, qty = 1): void => {
      setSuccessMessage(null);
      const code = rawCode.trim();
      if (code.length === 0) {
        setAlertMessage("Ingresa o escanea un código de barras.");
        return;
      }
      void (async (): Promise<void> => {
        setBarcodeBusy(true);
        try {
          const resolved = await resolveProductByBarcode(code, products);
          if (!resolved.ok) {
            setAlertMessage(resolved.message);
            return;
          }
          if (addProductToCart(resolved.product, qty)) {
            setBarcodeInput("");
            setSuccessMessage(
              `Añadido por código: ${resolved.product.sku} × ${qty}`,
            );
          }
        } finally {
          setBarcodeBusy(false);
        }
      })();
    },
    [addProductToCart, products],
  );

  const handleBarcodeSubmit = useCallback((): void => {
    addByBarcode(barcodeInput, 1);
  }, [addByBarcode, barcodeInput]);

  const removeLine = useCallback((lineId: string): void => {
    setLines((prev) => prev.filter((l) => l.lineId !== lineId));
    setAlertMessage(null);
  }, []);

  const updateLineUnitPrice = useCallback(
    (lineId: string, rawPrice: number): void => {
      const unitPrice =
        Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
      setLines((prev) =>
        prev.map((line) =>
          line.lineId === lineId ? { ...line, unitPrice } : line,
        ),
      );
      setAlertMessage(null);
    },
    [],
  );

  const updateLineQuantity = useCallback(
    (lineId: string, rawQty: number): void => {
      const qty =
        Number.isFinite(rawQty) && rawQty > 0 ? Math.floor(rawQty) : 1;
      setLines((prev) => {
        const line = prev.find((l) => l.lineId === lineId);
        if (!line) {
          return prev;
        }
        const product = activeProductsLookup[line.productId];
        if (!product) {
          return prev;
        }
        const check = validateCartLineAddition(product, qty, prev, lineId);
        if (!check.ok) {
          setAlertMessage(check.message);
          return prev;
        }
        setAlertMessage(null);
        return prev.map((l) =>
          l.lineId === lineId ? { ...l, quantity: qty } : l,
        );
      });
    },
    [products],
  );

  const clearCart = useCallback((): void => {
    setLines([]);
    setAlertMessage(null);
    setSuccessMessage(null);
  }, []);

const processSale = useCallback(
    (): void => {
      setSuccessMessage(null);
      if (lines.length === 0) {
        setAlertMessage("Añade al menos una línea al carrito.");
        return;
      }
      void (async (): Promise<void> => {
        const demand = new Map<string, number>();
        for (const line of lines) {
          demand.set(
            line.productId,
            (demand.get(line.productId) ?? 0) + line.quantity,
          );
        }
        if (!isApiBaseUrlConfigured()) {
          setAlertMessage(
            "Configura VITE_API_BASE_URL. Las ventas se guardan en el servidor.",
          );
          return;
        }
        
        // CORRECCIÓN DE STOCK USANDO EL MAPA UNIFICADO
        for (const [pid, qty] of demand) {
          const p = activeProductsLookup[pid];
          if (!p || qty > p.stock) {
            setAlertMessage(
              "Stock insuficiente: revisa cantidades antes de cobrar.",
            );
            return;
          }
        }
        const snapshotCount = lines.length;
        const snapshotTotal = lines.reduce((s, l) => s + saleLineSubtotal(l), 0);
        const snapCurrency = displayCurrency;
        
        // CORRECCIÓN DE GANANCIA EN EL SNAPSHOT
        const snapshotProfit = lines.reduce((s, line) => {
          const p = activeProductsLookup[line.productId];
          if (!p) {
            return s;
          }
          return s + (line.unitPrice - p.cost) * line.quantity;
        }, 0);

        setCheckoutBusy(true);
        setAlertMessage(null);
        try {
          const clientPayload =
            clientId.trim().length > 0 ? clientId.trim() : null;
          
          // MEJORA: Envío masivo en paralelo para evitar retrasos secuenciales
          const salePromises = lines.map((line) =>
            postSale({
              productId: line.productId,
              quantity: line.quantity,
              clientId: clientPayload,
              precioUnitario: formatMoneyForApi(line.unitPrice),
            })
          );
          
          await Promise.all(salePromises);

          window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
          window.dispatchEvent(new CustomEvent(SALES_HISTORY_UPDATED_EVENT));
          setLines([]);
          setAlertMessage(null);
          setSuccessMessage(
            `Venta registrada: ${snapshotCount} líneas. ${snapCurrency} ${snapshotTotal.toFixed(2)} · Ganancia ${snapCurrency} ${snapshotProfit.toFixed(2)}.`,
          );
        } catch (e) {
          setAlertMessage(apiErrorMessage(e));
        } finally {
          setCheckoutBusy(false);
        }
      })();
    },
    [clientId, displayCurrency, lines, activeProductsLookup], // Cambiamos products por activeProductsLookup
  );

const handleValidateSingle = useCallback((): void => {
    setSuccessMessage(null);
    
    // CORRECCIÓN: Buscamos en el mapa unificado usando el ID seleccionado
    const currentProduct = activeProductsLookup[productId];
    
    if (!currentProduct) {
      setAlertMessage("Selecciona un producto válido para validar su stock.");
      return;
    }
    
    const result = validateLineAgainstStock(currentProduct, quantity);
    if (!result.ok) {
      setAlertMessage(result.message);
      return;
    }
    
    // UX: Añadimos un mensaje de éxito para saber que la validación pasó con éxito
    setSuccessMessage(`Stock verificado: Hay unidades suficientes de ${currentProduct.name} (${currentProduct.stock} disponibles).`);
    setAlertMessage(null);
  }, [quantity, productId, activeProductsLookup]);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-amber-500">
          Ventas
        </p>
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">
          Caja rápida
        </h1>
        <p className="text-sm text-slate-400">
          Escanea el código con el celular o búscalo manualmente. Las ventas y
          márgenes se guardan en el servidor.
        </p>
      </header>

      {!isApiBaseUrlConfigured() ? (
        <div className="rounded-bento border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-100">
          Configura <code className="text-red-200">VITE_API_BASE_URL</code> para
          registrar ventas en el servidor.
        </div>
      ) : null}

      {isApiBaseUrlConfigured() ? (
        <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
          <SearchableSelect
            label="Cliente (opcional)"
            value={clientId}
            onChange={setClientId}
            options={clientOptions}
            resetQueryOnFocus
            clearLabel="Sin cliente"
            placeholder="Buscar cliente…"
            maxVisibleRows={10}
          />
        </section>
      ) : null}

      <section className="rounded-bento border border-amber-500/25 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <ScanBarcode className="h-4 w-4 text-amber-400" aria-hidden />
          Escanear código de barras
        </h2>
        <p className="mb-3 text-xs text-slate-500">
          Apunta la cámara del celular al código; el producto se añade al
          carrito al instante.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
          <input
            className="w-full flex-1 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
            value={barcodeInput}
            onChange={(event) => {
              setBarcodeInput(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                handleBarcodeSubmit();
              }
            }}
            inputMode="numeric"
            autoComplete="off"
            placeholder="Código manual o pistola lectora"
            disabled={barcodeBusy}
          />
          <button
            type="button"
            onClick={handleBarcodeSubmit}
            disabled={barcodeBusy}
            className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-amber-500/40 disabled:opacity-60"
          >
            {barcodeBusy ? "Buscando…" : "Añadir por código"}
          </button>
          <button
            type="button"
            onClick={() =>
              void openBarcodeScannerFlow(setScanOpen, setScanPreflightError)
            }
            disabled={barcodeBusy}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-amber-500/50 bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/25"
          >
            <Camera className="h-4 w-4" aria-hidden />
            Escanear
          </button>
        </div>
      </section>

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <ShoppingCart className="h-4 w-4 text-amber-400" aria-hidden />
          Agregar línea
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <SearchableSelect
              label="Producto"
              value={productId}
              onChange={setProductId}
              options={productOptions}
              resetQueryOnFocus
              clearLabel="Quitar selección y buscar otro"
              placeholder="Escribe SKU, nombre o stock para buscar…"
              maxVisibleRows={12}
              onQueryChange={(query) => setProductSearch(query)}
            />
          </div>
          <label className="block text-sm text-slate-200">
            Cantidad
            <NumberInput
              min={1}
              integer
              emptyOnFocusValue={1}
              fallbackValue={1}
              value={quantity}
              onChange={setQuantity}
            />
          </label>
        </div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={addToCart}
            className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            Añadir al carrito
          </button>
          <button
            type="button"
            onClick={handleValidateSingle}
            className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-amber-500/40"
          >
            Solo validar stock
          </button>
        </div>
      </section>

      <section className="rounded-bento border border-slate-800/80 bg-slate-900/50 p-4 shadow-glass backdrop-blur-md">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold text-slate-200">Carrito</h2>
          {lines.length > 0 ? (
            <button
              type="button"
              onClick={clearCart}
              className="self-start text-xs font-semibold text-slate-400 hover:text-amber-300 sm:self-auto"
            >
              Vaciar carrito
            </button>
          ) : null}
        </div>
        {lines.length === 0 ? (
          <p className="text-sm text-slate-500">
            Aún no hay líneas en esta venta.
          </p>
        ) : (
          <ul className="divide-y divide-slate-800/80">
            {lines.map((line) => {
              const p =
                products.find((x) => x.id === line.productId) ||
                cartProductsMap[line.productId];
              const listPrice = p?.price ?? 0;
              const priceAdjusted =
                p !== undefined &&
                Math.abs(line.unitPrice - listPrice) > 0.0001;
              return (
                <li
                  key={line.lineId}
                  className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-slate-500">
                      {p?.sku ?? line.productId}
                    </p>
                    <p className="font-medium text-slate-100">
                      {p?.name ?? "Producto"}
                    </p>
                    {p && priceAdjusted ? (
                      <p className="text-[11px] text-slate-500">
                        Lista: {displayCurrency} {listPrice.toFixed(2)}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 text-xs text-slate-400">
                      P. venta
                      <NumberInput
                        min={0}
                        step="0.01"
                        emptyOnFocusValue={listPrice}
                        fallbackValue={listPrice}
                        className="w-24 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-1 text-sm text-slate-100 ring-amber-500/30 focus:border-amber-500 focus:ring-2"
                        value={line.unitPrice}
                        onChange={(next) =>
                          updateLineUnitPrice(line.lineId, next)
                        }
                      />
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-400">
                      Cant.
                      <NumberInput
                        min={1}
                        integer
                        emptyOnFocusValue={1}
                        fallbackValue={1}
                        className="w-20 rounded-lg border border-slate-800 bg-slate-950/60 px-2 py-1 text-sm text-slate-100 ring-amber-500/30 focus:border-amber-500 focus:ring-2"
                        value={line.quantity}
                        onChange={(next) =>
                          updateLineQuantity(line.lineId, next)
                        }
                      />
                    </label>
                    <span className="text-sm font-semibold text-amber-200">
                      {displayCurrency} {saleLineSubtotal(line).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeLine(line.lineId)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 text-slate-400 hover:border-red-500/40 hover:text-red-300"
                      aria-label="Quitar línea"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {lines.length > 0 ? (
          <div className="mt-4 flex flex-col gap-3 border-t border-slate-800/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-lg font-semibold text-white">
                Total {displayCurrency} {total.toFixed(2)}
              </p>
              <p className="text-sm text-emerald-300/90">
                Ganancia estimada {displayCurrency} {cartProfit.toFixed(2)}
              </p>
            </div>
            <button
              type="button"
              onClick={processSale}
              disabled={checkoutBusy}
              className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {checkoutBusy ? "Registrando…" : "Cobrar"}
            </button>
          </div>
        ) : null}
      </section>

      {successMessage ? (
        <div className="flex items-start gap-3 rounded-bento border border-emerald-500/40 bg-emerald-500/10 p-4 text-sm text-emerald-100">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div className="flex-1">
            <p className="font-semibold">Listo</p>
            <p>{successMessage}</p>
            <button
              type="button"
              className="mt-2 text-xs font-semibold text-emerald-200 underline"
              onClick={() => setSuccessMessage(null)}
            >
              Cerrar aviso
            </button>
          </div>
        </div>
      ) : null}

      {alertMessage ? (
        <div className="flex items-start gap-3 rounded-bento border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-100">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
          <div>
            <p className="font-semibold">Atención</p>
            <p>{alertMessage}</p>
          </div>
        </div>
      ) : null}

      <BarcodeScannerSheet
        open={scanOpen}
        preflightError={scanPreflightError}
        onClose={() => {
          setScanOpen(false);
          setScanPreflightError(null);
        }}
        onDecoded={(code) => addByBarcode(code, 1)}
      />
    </div>
  );
}
