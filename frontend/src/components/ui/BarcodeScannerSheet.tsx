import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { formatCameraError, isCameraSecureContext } from '../../lib/camera';

/**
 * Props del panel de escaneo con cámara (códigos de barras 1D comunes en repuestos).
 */
export interface BarcodeScannerSheetProps {
  /** Abre el visor a pantalla completa. */
  open: boolean;
  /** Error detectado al pulsar «Escanear» (permiso, HTTPS, etc.). */
  preflightError?: string | null;
  /** Cierra sin leer código. */
  onClose: () => void;
  /** Se invoca una sola vez con el texto leído (EAN, Code128, etc.). */
  onDecoded: (value: string) => void;
}

function pickRearCameraId(
  devices: Array<{ id: string; label: string }>,
): string {
  const rear = devices.find((device) =>
    /back|rear|environment|trasera|trás|wide/i.test(device.label),
  );
  if (rear) {
    return rear.id;
  }
  if (devices.length > 1) {
    return devices[devices.length - 1].id;
  }
  return devices[0].id;
}

/**
 * Hoja modal con vista de cámara trasera (si existe) para leer código de barras.
 *
 * El permiso debe pedirse en el clic que abre el panel (`openBarcodeScannerFlow`).
 * Requiere HTTPS (o localhost).
 */
export function BarcodeScannerSheet(
  props: BarcodeScannerSheetProps,
): React.ReactElement | null {
  const { open, preflightError, onClose, onDecoded } = props;
  const elementId = useMemo(
    () => `hq-${Math.random().toString(36).slice(2, 12)}`,
    [],
  );
  const settledRef = useRef(false);
  const onDecodedRef = useRef(onDecoded);
  const onCloseRef = useRef(onClose);
  const [hint, setHint] = useState<string | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  onDecodedRef.current = onDecoded;
  onCloseRef.current = onClose;

  const blockingError = preflightError ?? cameraError;

  useEffect(() => {
    if (!open || preflightError) {
      return undefined;
    }
    if (!isCameraSecureContext()) {
      setCameraError(formatCameraError(new DOMException('Insecure context', 'SecurityError')));
      return undefined;
    }

    settledRef.current = false;
    setCameraError(null);
    setHint('Apunta al código; se cerrará al leerlo.');

    let cancelled = false;
    let scanner: import('html5-qrcode').Html5Qrcode | null = null;

    const finishWithCode = (text: string): void => {
      if (settledRef.current) {
        return;
      }
      settledRef.current = true;
      onDecodedRef.current(text.trim());
      onCloseRef.current();
    };

    void (async () => {
      try {
        const { Html5Qrcode, Html5QrcodeSupportedFormats } = await import('html5-qrcode');
        if (cancelled) {
          return;
        }

        const formats = [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.CODABAR,
          Html5QrcodeSupportedFormats.ITF,
        ];
        scanner = new Html5Qrcode(elementId, {
          formatsToSupport: formats,
          verbose: false,
        });

        const config = {
          fps: 8,
          qrbox: (viewfinderWidth: number, viewfinderHeight: number) => ({
            width: Math.floor(viewfinderWidth * 0.92),
            height: Math.min(240, Math.floor(viewfinderHeight * 0.42)),
          }),
        };

        const onScanSuccess = (decodedText: string): void => {
          void scanner
            ?.stop()
            .then(() => {
              scanner?.clear();
              finishWithCode(decodedText);
            })
            .catch(() => {
              scanner?.clear();
              finishWithCode(decodedText);
            });
        };

        const devices = await Html5Qrcode.getCameras();
        if (cancelled || !scanner) {
          return;
        }

        if (devices.length > 0) {
          const cameraId = pickRearCameraId(devices);
          try {
            await scanner.start(cameraId, config, onScanSuccess, () => {});
            return;
          } catch (deviceError) {
            if (cancelled) {
              return;
            }
            for (const device of devices) {
              if (device.id === cameraId) {
                continue;
              }
              try {
                await scanner.start(device.id, config, onScanSuccess, () => {});
                return;
              } catch {
                // probar siguiente cámara
              }
            }
            if (!cancelled) {
              setCameraError(formatCameraError(deviceError));
            }
            return;
          }
        }

        const tryStart = async (constraints: MediaTrackConstraints): Promise<void> => {
          if (!scanner) {
            return;
          }
          await scanner.start(constraints, config, onScanSuccess, () => {});
        };

        try {
          await tryStart({ facingMode: { ideal: 'environment' } });
        } catch {
          try {
            await tryStart({ facingMode: 'user' });
            setHint('Cámara frontal: orienta el código hacia el objetivo.');
          } catch {
            try {
              await tryStart({});
            } catch (fallbackError) {
              if (!cancelled) {
                setCameraError(formatCameraError(fallbackError));
              }
            }
          }
        }
      } catch (loadError) {
        if (!cancelled) {
          setCameraError(formatCameraError(loadError));
        }
      }
    })();

    return () => {
      cancelled = true;
      if (scanner?.isScanning) {
        void scanner.stop().finally(() => {
          scanner?.clear();
        });
      } else if (scanner) {
        scanner.clear();
      }
    };
  }, [open, elementId, preflightError]);

  useEffect(() => {
    if (open) {
      const previousOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = previousOverflow;
      };
    }
    return undefined;
  }, [open]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[70] flex flex-col bg-slate-950">
      <header className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-white">Escanear código de barras</h2>
          {hint && !preflightError ? (
            <p className="text-xs text-slate-400">{hint}</p>
          ) : null}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 text-slate-200 hover:text-amber-300"
          aria-label="Cerrar escáner"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </header>
      <div className="relative min-h-0 flex-1 bg-black">
        {!blockingError ? <div id={elementId} className="h-full w-full" /> : null}
      </div>
      {blockingError ? (
        <footer className="border-t border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-100">
          {blockingError}
        </footer>
      ) : null}
    </div>
  );
}
