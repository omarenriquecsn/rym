import React, { useRef, useState } from 'react';
import { Camera, ImagePlus, LoaderCircle, Trash2 } from 'lucide-react';
import { BarcodeScannerSheet } from '../../../components/ui/BarcodeScannerSheet';
import { NumberInput } from '../../../components/ui/NumberInput';
import {
  SearchableSelect,
  type SearchableSelectOption,
} from '../../../components/ui/SearchableSelect';
import { openBarcodeScannerFlow } from '../../../lib/camera';
import {
  optimizeImageForUpload,
  uploadProductImageToCloudinary,
} from '../../../lib/cloudinary';
import type { ProductDraft } from '../utils/productDraft';

/**
 * Props del formulario de alta / edición de repuesto.
 */
export interface ProductFormProps {
  /** Valores actuales del borrador. */
  draft: ProductDraft;
  /** Actualiza el borrador completo. */
  onChange: (next: ProductDraft) => void;
  /** Texto del botón principal de envío. */
  submitLabel: string;
  /** Mensaje de error de validación, si existe. */
  errorMessage: string | null;
  /** Envía el formulario (validación previa en el padre). */
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  /** Cancela sin guardar. */
  onCancel: () => void;
  /** Proveedores del servidor para selector con búsqueda. */
  supplierOptions?: readonly SearchableSelectOption[];
}

/**
 * Formulario de repuesto: datos comerciales, stock y clasificación por marcas.
 */
export function ProductForm(props: ProductFormProps): React.ReactElement {
  const { draft, onChange, submitLabel, errorMessage, onSubmit, onCancel, supplierOptions } =
    props;
  const [scanOpen, setScanOpen] = useState(false);
  const [scanPreflightError, setScanPreflightError] = useState<string | null>(null);
  const [imageBusy, setImageBusy] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const patch = (partial: Partial<ProductDraft>): void => {
    onChange({ ...draft, ...partial });
  };

  const handlePickImage = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    if (!file.type.startsWith('image/')) {
      setImageError('Selecciona un archivo de imagen válido.');
      event.target.value = '';
      return;
    }
    setImageBusy(true);
    setImageError(null);
    try {
      const optimized = await optimizeImageForUpload(file, {
        maxWidth: 1600,
        maxHeight: 1600,
        quality: 0.78,
      });
      const imageUrl = await uploadProductImageToCloudinary(optimized);
      patch({ imageUrl });
    } catch (error: unknown) {
      const message =
        error instanceof Error
          ? error.message
          : 'No fue posible subir la imagen.';
      setImageError(
        `No fue posible subir la imagen: ${message}`,
      );
    } finally {
      setImageBusy(false);
      event.target.value = '';
    }
  };

  return (
    <>
    <form className="space-y-4" onSubmit={onSubmit}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-slate-200">
          SKU *
          <input
            required
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
            value={draft.sku}
            onChange={(event) => patch({ sku: event.target.value })}
          />
        </label>
        <div className="block text-sm text-slate-200">
          <span className="block">Código de barras</span>
          <div className="mt-1 flex flex-col gap-2 sm:flex-row sm:items-stretch">
            <input
              className="w-full flex-1 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
              value={draft.barcode}
              onChange={(event) => patch({ barcode: event.target.value })}
              inputMode="numeric"
              autoComplete="off"
              placeholder="Manual o escaneo"
            />
            <button
              type="button"
              onClick={() => void openBarcodeScannerFlow(setScanOpen, setScanPreflightError)}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 md:hidden"
            >
              <Camera className="h-4 w-4" aria-hidden />
              Escanear
            </button>
          </div>
          <p className="mt-1 text-[11px] text-slate-500 md:hidden">
            Usa la cámara del teléfono (permiso requerido). En escritorio puedes teclear el código.
          </p>
        </div>
      </div>
      <label className="block text-sm text-slate-200">
        Ubicación en almacén
        <input
          className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
          value={draft.ubicacion}
          onChange={(event) => patch({ ubicacion: event.target.value })}
          autoComplete="off"
          placeholder="Ej. Pasillo A · Estante 3 · Nivel 2"
        />
        <p className="mt-1 text-[11px] text-slate-500">
          Ayuda al equipo a encontrar el repuesto en bodega.
        </p>
      </label>
      <label className="block text-sm text-slate-200">
        Nombre *
        <input
          required
          className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
          value={draft.name}
          onChange={(event) => patch({ name: event.target.value })}
        />
      </label>
      <div className="rounded-lg border border-slate-800/80 bg-slate-950/40 p-3">
        <p className="text-sm font-medium text-slate-200">Foto del repuesto</p>
        <p className="mt-1 text-xs text-slate-500">
          Se optimiza antes de subir (aprox. 1600px máx., calidad ~78%) para reducir
          consumo de créditos en Cloudinary.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={imageBusy}
            className="inline-flex items-center gap-2 rounded-lg border border-amber-500/50 bg-amber-500/15 px-3 py-2 text-sm font-semibold text-amber-200 hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {imageBusy ? (
              <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <ImagePlus className="h-4 w-4" aria-hidden />
            )}
            {imageBusy ? 'Subiendo…' : 'Subir imagen'}
          </button>
          {draft.imageUrl ? (
            <button
              type="button"
              onClick={() => patch({ imageUrl: '' })}
              className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 px-3 py-2 text-sm font-semibold text-red-200 hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" aria-hidden />
              Quitar
            </button>
          ) : null}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => {
            void handlePickImage(event);
          }}
        />
        {draft.imageUrl ? (
          <div className="mt-3 overflow-hidden rounded-lg border border-slate-800/80">
            <img
              src={draft.imageUrl}
              alt={`Vista previa ${draft.name || draft.sku || 'repuesto'}`}
              className="h-40 w-full object-cover"
            />
          </div>
        ) : null}
        {imageError ? (
          <p className="mt-2 text-xs text-red-300">{imageError}</p>
        ) : null}
      </div>
      <label className="block text-sm text-slate-200">
        Descripción
        <textarea
          rows={2}
          className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
          value={draft.description}
          onChange={(event) => patch({ description: event.target.value })}
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-slate-200">
          Categoría *
          <input
            required
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
            value={draft.category}
            onChange={(event) => patch({ category: event.target.value })}
          />
        </label>
        <label className="block text-sm text-slate-200">
          Moneda
          <select
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
            value={draft.currency}
            onChange={(event) =>
              patch({ currency: event.target.value as ProductDraft['currency'] })
            }
          >
            <option value="USD">USD</option>
            <option value="VES">VES</option>
          </select>
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm text-slate-200">
          Marca de vehículo *
          <input
            required
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
            value={draft.vehicleBrand}
            onChange={(event) => patch({ vehicleBrand: event.target.value })}
            placeholder="Toyota, Ford…"
          />
        </label>
        <label className="block text-sm text-slate-200">
          Marca de repuesto *
          <input
            required
            className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-500/30 focus:border-amber-500 focus:ring-2"
            value={draft.sparePartBrand}
            onChange={(event) => patch({ sparePartBrand: event.target.value })}
            placeholder="Mann, Brembo…"
          />
        </label>
      </div>
      {supplierOptions !== undefined ? (
        <div className="space-y-1">
          <SearchableSelect
            label="Proveedor"
            value={draft.providerId}
            onChange={(next) => patch({ providerId: next })}
            options={supplierOptions}
            clearLabel="Sin proveedor"
            placeholder="Buscar proveedor por nombre…"
            maxVisibleRows={12}
            resetQueryOnFocus
          />
          {supplierOptions.length === 0 ? (
            <p className="text-xs text-amber-200/80">
              Aún no hay proveedores. Regístralos en el menú Proveedores.
            </p>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          Carga proveedores desde el menú Proveedores para asignarlos aquí.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm text-slate-200">
          Costo
          <NumberInput
            min={0}
            step="0.01"
            value={draft.cost}
            onChange={(cost) => patch({ cost })}
          />
        </label>
        <label className="block text-sm text-slate-200">
          Precio venta
          <NumberInput
            min={0}
            step="0.01"
            value={draft.price}
            onChange={(price) => patch({ price })}
          />
        </label>
        <label className="block text-sm text-slate-200">
          Stock mínimo
          <NumberInput
            min={0}
            integer
            emptyOnFocusValue={1}
            fallbackValue={1}
            value={draft.minStock}
            onChange={(minStock) => patch({ minStock })}
          />
        </label>
      </div>
      <label className="block text-sm text-slate-200">
        Stock actual
        <NumberInput
          min={0}
          integer
          value={draft.stock}
          onChange={(stock) => patch({ stock })}
        />
      </label>

      {errorMessage ? (
        <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">
          {errorMessage}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-slate-500"
        >
          Cancelar
        </button>
        <button
          type="submit"
          className="rounded-xl bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
        >
          {submitLabel}
        </button>
      </div>
    </form>
    <BarcodeScannerSheet
      open={scanOpen}
      preflightError={scanPreflightError}
      onClose={() => {
        setScanOpen(false);
        setScanPreflightError(null);
      }}
      onDecoded={(value) => patch({ barcode: value })}
    />
    </>
  );
}
