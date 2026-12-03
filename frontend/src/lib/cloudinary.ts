/** Configuración de optimización antes de subir a Cloudinary. */
export interface ImageOptimizeOptions {
  maxWidth: number;
  maxHeight: number;
  quality: number;
}

/** Respuesta mínima usada por la app tras subir a Cloudinary. */
export interface CloudinaryUploadResult {
  secure_url: string;
}

interface CloudinaryErrorResult {
  error?: {
    message?: string;
  };
}

const DEFAULT_OPTIMIZE_OPTIONS: ImageOptimizeOptions = {
  maxWidth: 1600,
  maxHeight: 1600,
  quality: 0.78,
};

function loadCloudinaryEnv(): {
  cloudName: string;
  uploadPreset: string;
  folder?: string;
} {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim() ?? '';
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim() ?? '';
  const folder = import.meta.env.VITE_CLOUDINARY_FOLDER?.trim();
  if (!cloudName || !uploadPreset) {
    throw new Error(
      'Configura VITE_CLOUDINARY_CLOUD_NAME y VITE_CLOUDINARY_UPLOAD_PRESET.',
    );
  }
  return { cloudName, uploadPreset, folder: folder || undefined };
}

/**
 * Reduce peso y tamaño de imagen para ahorrar ancho de banda y créditos.
 *
 * @param file - Archivo original seleccionado por el usuario.
 * @param options - Límites de tamaño y calidad.
 */
export async function optimizeImageForUpload(
  file: File,
  options: Partial<ImageOptimizeOptions> = {},
): Promise<File> {
  const config: ImageOptimizeOptions = {
    ...DEFAULT_OPTIMIZE_OPTIONS,
    ...options,
  };
  const imageBitmap = await createImageBitmap(file);
  const ratio = Math.min(
    config.maxWidth / imageBitmap.width,
    config.maxHeight / imageBitmap.height,
    1,
  );
  const targetWidth = Math.max(1, Math.round(imageBitmap.width * ratio));
  const targetHeight = Math.max(1, Math.round(imageBitmap.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const context = canvas.getContext('2d');
  if (!context) {
    imageBitmap.close();
    throw new Error('No se pudo optimizar la imagen.');
  }
  context.drawImage(imageBitmap, 0, 0, targetWidth, targetHeight);
  imageBitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
          return;
        }
        reject(new Error('No se pudo generar la imagen optimizada.'));
      },
      'image/jpeg',
      config.quality,
    );
  });

  const baseName = file.name.replace(/\.[^.]+$/, '');
  return new File([blob], `${baseName}.jpg`, {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}

/**
 * Sube una imagen ya optimizada a Cloudinary usando preset unsigned.
 *
 * Nota: la app no guarda archivos binarios localmente; solo URL final.
 */
export async function uploadProductImageToCloudinary(
  optimizedFile: File,
): Promise<string> {
  const { cloudName, uploadPreset, folder } = loadCloudinaryEnv();
  const formData = new FormData();
  formData.append('file', optimizedFile);
  formData.append('upload_preset', uploadPreset);
  if (folder) {
    formData.append('folder', folder);
  }
  // Evitamos parámetros extra para máxima compatibilidad con presets unsigned.
  // La optimización principal ya se hace localmente (resize + quality).

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    },
  );
  const data: unknown = await response.json();
  if (!response.ok) {
    const err = data as CloudinaryErrorResult;
    const message =
      err.error?.message ??
      `Cloudinary respondió ${String(response.status)} al subir imagen.`;
    throw new Error(message);
  }
  const parsed = data as Partial<CloudinaryUploadResult>;
  if (!parsed.secure_url) {
    throw new Error('Cloudinary no devolvió URL segura.');
  }
  return parsed.secure_url;
}
