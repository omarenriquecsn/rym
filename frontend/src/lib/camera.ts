/**
 * La cámara solo funciona en contexto seguro (HTTPS o localhost).
 */
export function isCameraSecureContext(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  return window.isSecureContext;
}

export function formatCameraError(error: unknown): string {
  if (!isCameraSecureContext()) {
    return 'La cámara requiere HTTPS. Abre el sitio con https:// (no uses http://). En desarrollo solo funciona en localhost.';
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return 'Este navegador no permite acceder a la cámara.';
  }

  const name =
    error instanceof DOMException
      ? error.name
      : error instanceof Error && 'name' in error
        ? String((error as Error).name)
        : '';

  if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
    return 'Permiso de cámara denegado. En el navegador, permite la cámara para este sitio y vuelve a intentar.';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return 'No se detectó ninguna cámara en este dispositivo.';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return 'La cámara está en uso por otra aplicación. Ciérrala e intenta de nuevo.';
  }
  if (name === 'OverconstrainedError' || name === 'ConstraintNotSatisfiedError') {
    return 'No se pudo activar la cámara pedida. Prueba otro navegador o entrada manual del código.';
  }

  const message = error instanceof Error ? error.message : String(error);
  if (message && message !== '[object Object]') {
    return `No se pudo usar la cámara: ${message}`;
  }

  return 'No se pudo usar la cámara. Comprueba permisos, HTTPS o prueba en otro navegador.';
}

/**
 * Pide permiso de cámara en el mismo gesto del usuario (clic).
 * Debe llamarse desde onClick, no desde useEffect, para Safari/iOS.
 */
export async function primeCameraForBarcodeScan(): Promise<string | null> {
  void import('html5-qrcode');

  if (!isCameraSecureContext()) {
    return formatCameraError(new DOMException('Insecure context', 'SecurityError'));
  }

  if (!navigator.mediaDevices?.getUserMedia) {
    return formatCameraError(new Error('getUserMedia no disponible'));
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
    });
    stream.getTracks().forEach((track) => track.stop());
    return null;
  } catch (firstError) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      stream.getTracks().forEach((track) => track.stop());
      return null;
    } catch (secondError) {
      return formatCameraError(secondError ?? firstError);
    }
  }
}

export async function openBarcodeScannerFlow(
  setOpen: (open: boolean) => void,
  setPreflightError: (message: string | null) => void,
): Promise<void> {
  setPreflightError(null);
  const error = await primeCameraForBarcodeScan();
  if (error) {
    setPreflightError(error);
  }
  setOpen(true);
}
