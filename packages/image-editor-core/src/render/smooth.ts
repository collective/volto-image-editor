/**
 * Edge-preserving image beautifier/smoother: removes harsh "crispy" noise,
 * grain and compression artifacts while preserving main edges, finished with
 * a subtle soft-focus luminance polish.
 */

const MAX_DIFF = 255 * 3;

function buildSpatialLut(radius: number): Float32Array {
  const sigma = Math.max(0.8, radius * 0.65);
  const denom = 2 * sigma * sigma;
  const lut = new Float32Array(radius + 1);
  for (let d = 0; d <= radius; d += 1) {
    lut[d] = Math.exp(-(d * d) / denom);
  }
  return lut;
}

function buildRangeLut(sigmaRange: number): Float32Array {
  // Manhattan RGB distance ranges 0..765 (~2.2x single-channel sigma).
  const sigma = sigmaRange * 2.2;
  const denom = 2 * sigma * sigma;
  const lut = new Float32Array(MAX_DIFF + 1);
  for (let d = 0; d <= MAX_DIFF; d += 1) {
    lut[d] = Math.exp(-(d * d) / denom);
  }
  return lut;
}

/**
 * Applies edge-preserving smoothing and subtle soft-focus polish in place.
 *
 * `amount` is in `0..100`; `scale` adjusts the spatial radius proportionally
 * so preview canvases and full-resolution exports match closely.
 */
export function applySmooth(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  amount: number,
  scale = 1,
): void {
  if (amount <= 0 || width <= 0 || height <= 0) return;
  const t = Math.max(0, Math.min(100, amount)) / 100;
  const radius = Math.max(
    1,
    Math.min(10, Math.round((1 + t * 5) * Math.max(0.5, Math.min(2, scale)))),
  );
  const spatial = buildSpatialLut(radius);
  const range = buildRangeLut(16 + t * 44);
  const temp = new Uint8ClampedArray(data.length);

  // Horizontal edge-preserving pass: data -> temp
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const idx = (row + x) * 4;
      const ca = data[idx + 3];
      if (ca === 0) {
        temp[idx] = data[idx];
        temp[idx + 1] = data[idx + 1];
        temp[idx + 2] = data[idx + 2];
        temp[idx + 3] = 0;
        continue;
      }
      const cr = data[idx];
      const cg = data[idx + 1];
      const cb = data[idx + 2];
      let sr = cr;
      let sg = cg;
      let sb = cb;
      let wSum = 1;
      const xMin = Math.max(0, x - radius);
      const xMax = Math.min(width - 1, x + radius);
      for (let nx = xMin; nx <= xMax; nx += 1) {
        if (nx === x) continue;
        const nIdx = (row + nx) * 4;
        const na = data[nIdx + 3];
        if (na === 0) continue;
        const nr = data[nIdx];
        const ng = data[nIdx + 1];
        const nb = data[nIdx + 2];
        const diff =
          (nr > cr ? nr - cr : cr - nr) +
          (ng > cg ? ng - cg : cg - ng) +
          (nb > cb ? nb - cb : cb - nb);
        const w = spatial[nx > x ? nx - x : x - nx] * range[diff] * (na / 255);
        sr += nr * w;
        sg += ng * w;
        sb += nb * w;
        wSum += w;
      }
      const inv = 1 / wSum;
      temp[idx] = Math.round(sr * inv);
      temp[idx + 1] = Math.round(sg * inv);
      temp[idx + 2] = Math.round(sb * inv);
      temp[idx + 3] = ca;
    }
  }

  // Vertical edge-preserving pass + subtle soft-focus polish: temp -> data
  const glow = t * 0.08;
  for (let y = 0; y < height; y += 1) {
    const yMin = Math.max(0, y - radius);
    const yMax = Math.min(height - 1, y + radius);
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const ca = temp[idx + 3];
      if (ca === 0) continue;
      const cr = temp[idx];
      const cg = temp[idx + 1];
      const cb = temp[idx + 2];
      let sr = cr;
      let sg = cg;
      let sb = cb;
      let wSum = 1;
      for (let ny = yMin; ny <= yMax; ny += 1) {
        if (ny === y) continue;
        const nIdx = (ny * width + x) * 4;
        const na = temp[nIdx + 3];
        if (na === 0) continue;
        const nr = temp[nIdx];
        const ng = temp[nIdx + 1];
        const nb = temp[nIdx + 2];
        const diff =
          (nr > cr ? nr - cr : cr - nr) +
          (ng > cg ? ng - cg : cg - ng) +
          (nb > cb ? nb - cb : cb - nb);
        const w = spatial[ny > y ? ny - y : y - ny] * range[diff] * (na / 255);
        sr += nr * w;
        sg += ng * w;
        sb += nb * w;
        wSum += w;
      }
      const inv = 1 / wSum;
      let r = sr * inv;
      let g = sg * inv;
      let b = sb * inv;
      if (glow > 0) {
        // Subtle screen soft-glow lift: softens harsh micro-contrast while
        // keeping pure black (0) and pure white (255) anchored.
        const lr = 255 - ((255 - r) * (255 - r)) / 255;
        const lg = 255 - ((255 - g) * (255 - g)) / 255;
        const lb = 255 - ((255 - b) * (255 - b)) / 255;
        r += (lr - r) * glow;
        g += (lg - g) * glow;
        b += (lb - b) * glow;
      }
      data[idx] = Math.round(r);
      data[idx + 1] = Math.round(g);
      data[idx + 2] = Math.round(b);
    }
  }
}
