import type { Crop, Design, Layer } from './types';

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export type Handle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

export const HANDLES: Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

const RAD = Math.PI / 180;

export function rotatePoint(point: Point, degrees: number): Point {
  if (!degrees) return point;
  const cos = Math.cos(degrees * RAD);
  const sin = Math.sin(degrees * RAD);
  return {
    x: point.x * cos - point.y * sin,
    y: point.x * sin + point.y * cos,
  };
}

export const center = (rect: Rect): Point => ({
  x: rect.x + rect.width / 2,
  y: rect.y + rect.height / 2,
});

const handleSign = (handle: Handle) => ({
  x: handle.includes('e') ? 1 : handle.includes('w') ? -1 : 0,
  y: handle.includes('s') ? 1 : handle.includes('n') ? -1 : 0,
});

/**
 * The rectangle after dragging one of its handles by `delta` (canvas
 * pixels), for a rectangle rotated by `rotation` degrees. The opposite
 * handle stays where it is. With `keepRatio`, corners keep the proportions.
 */
export function resizeRect(
  start: Rect,
  rotation: number,
  handle: Handle,
  delta: Point,
  keepRatio = false,
  minSize = 1,
): Rect {
  const local = rotatePoint(delta, -rotation);
  const sign = handleSign(handle);
  let width = start.width + sign.x * local.x;
  let height = start.height + sign.y * local.y;
  if (keepRatio && sign.x && sign.y) {
    const scale = Math.max(width / start.width, height / start.height);
    width = start.width * scale;
    height = start.height * scale;
  }
  width = Math.max(minSize, width);
  height = Math.max(minSize, height);
  const shift = rotatePoint(
    {
      x: (sign.x * (width - start.width)) / 2,
      y: (sign.y * (height - start.height)) / 2,
    },
    rotation,
  );
  const c = center(start);
  return {
    x: c.x + shift.x - width / 2,
    y: c.y + shift.y - height / 2,
    width,
    height,
  };
}

/** The angle, in degrees, of the line from `origin` to `point`, 0 = up. */
export function angleTo(origin: Point, point: Point): number {
  const degrees = Math.atan2(point.y - origin.y, point.x - origin.x) / RAD + 90;
  return normalizeAngle(degrees);
}

/** An angle in (-180, 180]. */
export function normalizeAngle(degrees: number): number {
  let angle = degrees % 360;
  if (angle > 180) angle -= 360;
  if (angle <= -180) angle += 360;
  return Math.round(angle * 100) / 100;
}

export const snapAngle = (degrees: number, step = 15) =>
  normalizeAngle(Math.round(degrees / step) * step);

/** The box around a rectangle once rotated. */
export function boundingBox(rect: Rect, rotation = 0): Rect {
  if (!rotation) return rect;
  const c = center(rect);
  const corners = [
    { x: -rect.width / 2, y: -rect.height / 2 },
    { x: rect.width / 2, y: -rect.height / 2 },
    { x: rect.width / 2, y: rect.height / 2 },
    { x: -rect.width / 2, y: rect.height / 2 },
  ].map((corner) => rotatePoint(corner, rotation));
  const xs = corners.map((corner) => corner.x + c.x);
  const ys = corners.map((corner) => corner.y + c.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

export interface Guides {
  vertical: number[];
  horizontal: number[];
}

/**
 * Snaps a moved layer's box to the canvas edges and center and to the other
 * layers' edges and centers. Returns the offset to add and the guides hit.
 */
export function snapMove(
  box: Rect,
  design: Design,
  movingId: string,
  tolerance: number,
): { dx: number; dy: number; guides: Guides } {
  const xs = [0, design.width / 2, design.width];
  const ys = [0, design.height / 2, design.height];
  for (const layer of design.layers) {
    if (layer.id === movingId || layer.visible === false) continue;
    const other = boundingBox(layer, layer.rotation);
    xs.push(other.x, other.x + other.width / 2, other.x + other.width);
    ys.push(other.y, other.y + other.height / 2, other.y + other.height);
  }
  const best = (edges: number[], targets: number[]) => {
    let found: { delta: number; at: number } | null = null;
    for (const edge of edges)
      for (const target of targets) {
        const delta = target - edge;
        if (
          Math.abs(delta) <= tolerance &&
          (!found || Math.abs(delta) < Math.abs(found.delta))
        )
          found = { delta, at: target };
      }
    return found;
  };
  const x = best([box.x, box.x + box.width / 2, box.x + box.width], xs);
  const y = best([box.y, box.y + box.height / 2, box.y + box.height], ys);
  return {
    dx: x?.delta ?? 0,
    dy: y?.delta ?? 0,
    guides: {
      vertical: x ? [x.at] : [],
      horizontal: y ? [y.at] : [],
    },
  };
}

export const FULL_CROP: Crop = { x: 0, y: 0, width: 1, height: 1 };

/** A crop as seen on screen, where the image may be flipped. */
export function displayCrop(crop: Crop, flipX = false, flipY = false): Crop {
  return {
    ...crop,
    x: flipX ? 1 - crop.x - crop.width : crop.x,
    y: flipY ? 1 - crop.y - crop.height : crop.y,
  };
}

/** Flipping is its own inverse. */
export const sourceCrop = displayCrop;

/**
 * Where an image layer goes when its (on screen) crop changes from `from` to
 * `to`: the image stays put and the frame moves over it.
 */
export function rectForCrop(
  layer: Pick<Layer, 'x' | 'y' | 'width' | 'height' | 'rotation'>,
  from: Crop,
  to: Crop,
): Rect {
  const fullWidth = layer.width / from.width;
  const fullHeight = layer.height / from.height;
  const width = to.width * fullWidth;
  const height = to.height * fullHeight;
  const offset = {
    x: (to.x - from.x) * fullWidth + width / 2 - layer.width / 2,
    y: (to.y - from.y) * fullHeight + height / 2 - layer.height / 2,
  };
  const shift = rotatePoint(offset, layer.rotation ?? 0);
  const c = center(layer);
  return {
    x: c.x + shift.x - width / 2,
    y: c.y + shift.y - height / 2,
    width,
    height,
  };
}

/** Keeps a crop inside the image, at least `min` of its size. */
export function clampCrop(crop: Crop, min = 0.02): Crop {
  const width = Math.min(1, Math.max(min, crop.width));
  const height = Math.min(1, Math.max(min, crop.height));
  return {
    x: Math.min(1 - width, Math.max(0, crop.x)),
    y: Math.min(1 - height, Math.max(0, crop.y)),
    width,
    height,
  };
}

/**
 * The crop after dragging a handle by `delta`, given as fractions of the
 * image. With `ratio` (width / height, in image pixels), it keeps that shape.
 */
export function resizeCrop(
  start: Crop,
  handle: Handle,
  delta: Point,
  ratio: number | null,
  imageRatio: number,
): Crop {
  const sign = handleSign(handle);
  let { x, y, width, height } = start;
  if (sign.x < 0) {
    x = Math.min(start.x + start.width, Math.max(0, start.x + delta.x));
    width = start.x + start.width - x;
  } else if (sign.x > 0) width = Math.min(1 - start.x, start.width + delta.x);
  if (sign.y < 0) {
    y = Math.min(start.y + start.height, Math.max(0, start.y + delta.y));
    height = start.y + start.height - y;
  } else if (sign.y > 0) height = Math.min(1 - start.y, start.height + delta.y);
  let crop = { x, y, width, height };
  if (ratio) crop = fitCropRatio(crop, ratio, imageRatio, handle);
  return clampCrop(crop);
}

/**
 * The largest crop of `ratio` (width / height, in image pixels) inside
 * `crop`, anchored at the side or corner opposite to `handle`, or centered.
 */
export function fitCropRatio(
  crop: Crop,
  ratio: number,
  imageRatio: number,
  handle?: Handle,
): Crop {
  // In fractions, width / height = ratio / imageRatio.
  const fractionRatio = ratio / imageRatio;
  let width = crop.width;
  let height = width / fractionRatio;
  if (height > crop.height) {
    height = crop.height;
    width = height * fractionRatio;
  }
  const sign = handle ? handleSign(handle) : { x: 0, y: 0 };
  const x =
    sign.x < 0
      ? crop.x + crop.width - width
      : sign.x > 0
        ? crop.x
        : crop.x + (crop.width - width) / 2;
  const y =
    sign.y < 0
      ? crop.y + crop.height - height
      : sign.y > 0
        ? crop.y
        : crop.y + (crop.height - height) / 2;
  return { x, y, width, height };
}

export const round = (value: number, digits = 0) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};
