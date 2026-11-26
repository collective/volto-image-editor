/** Loading images, and turning files and URLs into data URLs. */

export const ACCEPTED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
];

export interface NaturalSize {
  width: number;
  height: number;
}

const cache = new Map<string, Promise<HTMLImageElement>>();

const isCrossOrigin = (url: string) => {
  if (typeof window === 'undefined' || !/^https?:/i.test(url)) return false;
  try {
    return new URL(url, window.location.href).origin !== window.location.origin;
  } catch {
    return false;
  }
};

/** Loads an image once; cross-origin images ask for CORS, to export them. */
export function loadImage(url: string): Promise<HTMLImageElement> {
  const cached = cache.get(url);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    if (isCrossOrigin(url)) image.crossOrigin = 'anonymous';
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => {
      cache.delete(url);
      reject(new Error(`Could not load the image ${url.slice(0, 100)}`));
    };
    image.src = url;
  });
  cache.set(url, promise);
  return promise;
}

export async function naturalSize(url: string): Promise<NaturalSize> {
  const image = await loadImage(url);
  return { width: image.naturalWidth || 1, height: image.naturalHeight || 1 };
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Read failed'));
    reader.readAsDataURL(blob);
  });
}

/** The bytes of a URL as a data URL, keeping its format. */
export async function urlToDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok)
    throw new Error(`Could not fetch ${url} (${response.status})`);
  return blobToDataUrl(await response.blob());
}

export const contentTypeOf = (dataUrl: string) =>
  /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? '';

/** Approximate bytes of a base64 data URL. */
export const dataUrlBytes = (dataUrl: string) =>
  Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);

/**
 * Reads an image file. An image larger than `maxSize` on its longest side
 * is scaled down, in its own format (PNG for GIF, whose animation is lost
 * anyway once drawn).
 */
export async function readImageFile(
  file: Blob,
  maxSize: number,
): Promise<{ src: string; width: number; height: number }> {
  const src = await blobToDataUrl(file);
  const image = await loadImage(src);
  const width = image.naturalWidth;
  const height = image.naturalHeight;
  const longest = Math.max(width, height);
  if (longest <= maxSize) return { src, width, height };
  const scale = maxSize / longest;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return { src, width, height };
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  const type =
    file.type === 'image/jpeg' || file.type === 'image/webp'
      ? file.type
      : 'image/png';
  cache.delete(src);
  return {
    src: canvas.toDataURL(type, 0.92),
    width: canvas.width,
    height: canvas.height,
  };
}
