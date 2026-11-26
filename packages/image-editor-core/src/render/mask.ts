/**
 * Pixel operations for alpha-mask editing: magic-wand flood fill, brush
 * painting, hover outline rendering, and alpha channel extraction.
 */

/**
 * Flood-fills contiguous pixels whose RGB color is within `tolerance` (0–100)
 * of the seed pixel in `rgba`. Returns a 0/1 mask of length `width * height`,
 * or `null` if the seed is out of bounds or fully transparent.
 */
export function floodFillMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  seedX: number,
  seedY: number,
  tolerance = 24,
): Uint8Array | null {
  if (seedX < 0 || seedY < 0 || seedX >= width || seedY >= height) return null;
  const total = width * height;
  const seedIndex = seedY * width + seedX;
  const seedOffset = seedIndex * 4;
  if (rgba[seedOffset + 3] === 0) return null;

  const sr = rgba[seedOffset];
  const sg = rgba[seedOffset + 1];
  const sb = rgba[seedOffset + 2];
  // Scale 0..100 tolerance into 0..255 channel distance (3 channels).
  const channelLimit = (Math.max(0, Math.min(100, tolerance)) * 255) / 100;
  const maxDistSq = channelLimit * channelLimit * 3;

  const mask = new Uint8Array(total);
  const queue = new Uint32Array(total);
  let head = 0;
  let tail = 0;

  mask[seedIndex] = 1;
  queue[tail++] = seedIndex;

  while (head < tail) {
    const p = queue[head++];
    const px = p % width;
    const py = (p - px) / width;

    const neighbors: number[] = [];
    if (px > 0) neighbors.push(p - 1);
    if (px < width - 1) neighbors.push(p + 1);
    if (py > 0) neighbors.push(p - width);
    if (py < height - 1) neighbors.push(p + width);

    for (let i = 0; i < neighbors.length; i++) {
      const np = neighbors[i];
      if (mask[np]) continue;
      const offset = np * 4;
      if (rgba[offset + 3] === 0) continue;
      const dr = rgba[offset] - sr;
      const dg = rgba[offset + 1] - sg;
      const db = rgba[offset + 2] - sb;
      if (dr * dr + dg * dg + db * db > maxDistSq) continue;
      mask[np] = 1;
      queue[tail++] = np;
    }
  }

  return mask;
}

/**
 * Applies a binary selection mask to an RGBA alpha mask buffer: sets selected
 * pixels to alpha 0 (erase) or opaque white 255 (restore).
 */
export function applySelectionToMask(
  maskRgba: Uint8ClampedArray,
  selection: Uint8Array,
  erase: boolean,
): boolean {
  let changed = false;
  const targetAlpha = erase ? 0 : 255;
  for (let i = 0; i < selection.length; i++) {
    if (!selection[i]) continue;
    const offset = i * 4;
    if (maskRgba[offset + 3] !== targetAlpha) changed = true;
    maskRgba[offset] = 255;
    maskRgba[offset + 1] = 255;
    maskRgba[offset + 2] = 255;
    maskRgba[offset + 3] = targetAlpha;
  }
  return changed;
}

/**
 * Stamps a circle or square brush along the segment `(x0, y0) -> (x1, y1)` on
 * an RGBA alpha mask buffer.
 */
export function paintBrushStroke(
  maskRgba: Uint8ClampedArray,
  width: number,
  height: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  radius: number,
  shape: 'circle' | 'square',
  erase: boolean,
): boolean {
  const r = Math.max(1, Math.round(radius));
  const r2 = r * r;
  const targetAlpha = erase ? 0 : 255;
  const dist = Math.hypot(x1 - x0, y1 - y0);
  const step = Math.max(1, r / 3);
  const steps = Math.max(1, Math.ceil(dist / step));
  let changed = false;

  for (let s = 0; s <= steps; s++) {
    const t = steps === 0 ? 0 : s / steps;
    const cx = Math.round(x0 + (x1 - x0) * t);
    const cy = Math.round(y0 + (y1 - y0) * t);
    const minX = Math.max(0, cx - r);
    const maxX = Math.min(width - 1, cx + r);
    const minY = Math.max(0, cy - r);
    const maxY = Math.min(height - 1, cy + r);

    for (let py = minY; py <= maxY; py++) {
      const dy = py - cy;
      for (let px = minX; px <= maxX; px++) {
        const dx = px - cx;
        if (shape === 'circle' && dx * dx + dy * dy > r2) continue;
        const offset = (py * width + px) * 4;
        if (maskRgba[offset + 3] !== targetAlpha) changed = true;
        maskRgba[offset] = 255;
        maskRgba[offset + 1] = 255;
        maskRgba[offset + 2] = 255;
        maskRgba[offset + 3] = targetAlpha;
      }
    }
  }
  return changed;
}

/** Returns true when every pixel in the mask is fully opaque (alpha 255). */
export function isOpaqueMask(maskRgba: Uint8ClampedArray): boolean {
  for (let i = 3; i < maskRgba.length; i += 4) {
    if (maskRgba[i] !== 255) return false;
  }
  return true;
}

/**
 * Draws a high-contrast dashed outline and subtle tint for a magic-wand
 * selection into a preview RGBA buffer (same size as the mask).
 */
export function drawWandPreview(
  previewRgba: Uint8ClampedArray,
  selection: Uint8Array,
  width: number,
  height: number,
  erase: boolean,
): void {
  const [tr, tg, tb] = erase ? [220, 38, 38] : [0, 126, 177];
  for (let y = 0; y < height; y++) {
    const row = y * width;
    for (let x = 0; x < width; x++) {
      const i = row + x;
      if (!selection[i]) continue;
      const edge =
        x === 0 ||
        y === 0 ||
        x === width - 1 ||
        y === height - 1 ||
        !selection[i - 1] ||
        !selection[i + 1] ||
        !selection[i - width] ||
        !selection[i + width];
      const offset = i * 4;
      if (edge) {
        const dash = ((x + y) >> 2) & 1;
        previewRgba[offset] = dash ? 255 : tr;
        previewRgba[offset + 1] = dash ? 255 : tg;
        previewRgba[offset + 2] = dash ? 255 : tb;
        previewRgba[offset + 3] = 240;
      } else {
        // Subtle tint inside the hovered region so the selection is clear.
        const a = 0.25;
        previewRgba[offset] = Math.round(
          previewRgba[offset] * (1 - a) + tr * a,
        );
        previewRgba[offset + 1] = Math.round(
          previewRgba[offset + 1] * (1 - a) + tg * a,
        );
        previewRgba[offset + 2] = Math.round(
          previewRgba[offset + 2] * (1 - a) + tb * a,
        );
        previewRgba[offset + 3] = Math.max(previewRgba[offset + 3], 90);
      }
    }
  }
}

/**
 * Extracts the alpha channel of `image` into a clean white-plus-alpha PNG
 * data URL suitable for `ImageLayer.alphaMask`. Returns `null` when canvas
 * pixel access is unavailable (e.g. non-browser test environments).
 */
export function extractAlphaMask(
  image: HTMLImageElement,
  width: number,
  height: number,
): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(image, 0, 0, width, height);
  const pixels = ctx.getImageData(0, 0, width, height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 255;
    data[i + 1] = 255;
    data[i + 2] = 255;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL('image/png');
}
