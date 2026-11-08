/** Longest side after resizing; sharp on phones and retina screens, small on 4G. */
const MAX_DIMENSION = 1600;
const WEBP_QUALITY = 0.82;

export interface ResizedImage {
  readonly blob: Blob;
  readonly width: number;
  readonly height: number;
}

/**
 * Resizes and re-encodes a photo in the browser before upload, so guests download a
 * ~200 KB WebP instead of a multi-megabyte camera photo, without a paid image service.
 * Browsers without WebP encoding fall back to PNG (the returned blob has the real type).
 */
export async function resizeImage(file: File): Promise<ResizedImage> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(bitmap.width, bitmap.height),
  );
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("Browser ini tidak bisa memproses gambar.");
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", WEBP_QUALITY),
  );
  if (!blob) {
    throw new Error("Gagal memproses gambar.");
  }
  return { blob, width, height };
}
