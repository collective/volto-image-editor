import type { ImageFilters } from '../model/types';

/**
 * Image adjustments. The stage uses CSS filters; the export uses the canvas
 * `filter` where the browser has it, and otherwise the same color matrices
 * the CSS filters are defined with (Filter Effects Module, level 1).
 */

export const NO_FILTERS: Required<ImageFilters> = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  blur: 0,
  smooth: 0,
};

export const hasFilters = (filters?: ImageFilters) =>
  !!filters &&
  Object.entries(filters).some(
    ([, value]) => typeof value === 'number' && value !== 0,
  );

export const hasCssFilters = (filters?: ImageFilters) =>
  !!filters &&
  (['brightness', 'contrast', 'saturation', 'hue', 'blur'] as const).some(
    (key) => typeof filters[key] === 'number' && filters[key] !== 0,
  );

/** The CSS `filter` value; blur is scaled to the screen with `scale`. */
export function cssFilter(filters?: ImageFilters, scale = 1): string {
  if (!filters) return 'none';
  const parts: string[] = [];
  const {
    brightness = 0,
    contrast = 0,
    saturation = 0,
    hue = 0,
    blur = 0,
  } = filters;
  if (brightness) parts.push(`brightness(${1 + brightness / 100})`);
  if (contrast) parts.push(`contrast(${1 + contrast / 100})`);
  if (saturation) parts.push(`saturate(${1 + saturation / 100})`);
  if (hue) parts.push(`hue-rotate(${hue}deg)`);
  if (blur) parts.push(`blur(${blur * scale}px)`);
  return parts.length ? parts.join(' ') : 'none';
}

type Matrix = number[]; // 4×5, row-major, as in feColorMatrix

const identity = (): Matrix => [
  1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0,
];

function multiply(a: Matrix, b: Matrix): Matrix {
  // (a · b) for 4×5 matrices extended with an implicit [0 0 0 0 1] row.
  const out: Matrix = new Array(20).fill(0);
  for (let row = 0; row < 4; row += 1)
    for (let col = 0; col < 5; col += 1) {
      let sum = col === 4 ? a[row * 5 + 4] : 0;
      for (let k = 0; k < 4; k += 1) sum += a[row * 5 + k] * b[k * 5 + col];
      out[row * 5 + col] = sum;
    }
  return out;
}

const brightnessMatrix = (amount: number): Matrix => [
  amount,
  0,
  0,
  0,
  0,
  0,
  amount,
  0,
  0,
  0,
  0,
  0,
  amount,
  0,
  0,
  0,
  0,
  0,
  1,
  0,
];

const contrastMatrix = (amount: number): Matrix => {
  const offset = 0.5 - 0.5 * amount;
  return [
    amount,
    0,
    0,
    0,
    offset,
    0,
    amount,
    0,
    0,
    offset,
    0,
    0,
    amount,
    0,
    offset,
    0,
    0,
    0,
    1,
    0,
  ];
};

const saturateMatrix = (s: number): Matrix => [
  0.213 + 0.787 * s,
  0.715 - 0.715 * s,
  0.072 - 0.072 * s,
  0,
  0,
  0.213 - 0.213 * s,
  0.715 + 0.285 * s,
  0.072 - 0.072 * s,
  0,
  0,
  0.213 - 0.213 * s,
  0.715 - 0.715 * s,
  0.072 + 0.928 * s,
  0,
  0,
  0,
  0,
  0,
  1,
  0,
];

const hueMatrix = (degrees: number): Matrix => {
  const a = (degrees * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [
    0.213 + cos * 0.787 - sin * 0.213,
    0.715 - cos * 0.715 - sin * 0.715,
    0.072 - cos * 0.072 + sin * 0.928,
    0,
    0,
    0.213 - cos * 0.213 + sin * 0.143,
    0.715 + cos * 0.285 + sin * 0.14,
    0.072 - cos * 0.072 - sin * 0.283,
    0,
    0,
    0.213 - cos * 0.213 - sin * 0.787,
    0.715 - cos * 0.715 + sin * 0.715,
    0.072 + cos * 0.928 + sin * 0.072,
    0,
    0,
    0,
    0,
    0,
    1,
    0,
  ];
};

/** The color matrix of the filters, applied in CSS order. */
export function filterMatrix(filters: ImageFilters): Matrix {
  let matrix = identity();
  const { brightness = 0, contrast = 0, saturation = 0, hue = 0 } = filters;
  // Each later filter applies to the result of the earlier ones.
  if (brightness)
    matrix = multiply(brightnessMatrix(1 + brightness / 100), matrix);
  if (contrast) matrix = multiply(contrastMatrix(1 + contrast / 100), matrix);
  if (saturation)
    matrix = multiply(saturateMatrix(1 + saturation / 100), matrix);
  if (hue) matrix = multiply(hueMatrix(hue), matrix);
  return matrix;
}

const clamp = (value: number) => (value < 0 ? 0 : value > 255 ? 255 : value);

/** Applies a color matrix to the pixels, in place. */
export function applyMatrix(data: Uint8ClampedArray, matrix: Matrix) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;
    const a = data[i + 3] / 255;
    data[i] = clamp(
      (matrix[0] * r +
        matrix[1] * g +
        matrix[2] * b +
        matrix[3] * a +
        matrix[4]) *
        255,
    );
    data[i + 1] = clamp(
      (matrix[5] * r +
        matrix[6] * g +
        matrix[7] * b +
        matrix[8] * a +
        matrix[9]) *
        255,
    );
    data[i + 2] = clamp(
      (matrix[10] * r +
        matrix[11] * g +
        matrix[12] * b +
        matrix[13] * a +
        matrix[14]) *
        255,
    );
  }
}

let canvasFilterSupport: boolean | undefined;

/** Whether the 2D canvas applies `ctx.filter` (Safari before 18 does not). */
export function supportsCanvasFilter(): boolean {
  if (canvasFilterSupport !== undefined) return canvasFilterSupport;
  canvasFilterSupport = false;
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (ctx && 'filter' in ctx) {
      ctx.filter = 'blur(1px)';
      canvasFilterSupport = ctx.filter === 'blur(1px)';
    }
  } catch {
    canvasFilterSupport = false;
  }
  return canvasFilterSupport;
}
