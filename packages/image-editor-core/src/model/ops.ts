import { newId } from './defaults';
import { boundingBox } from './geometry';
import type { Design, Layer, LayerPatch } from './types';

/** Pure changes to a design; each returns a new design or the same one. */

export const findLayer = (design: Design, id: string | null): Layer | null =>
  (id && design.layers.find((layer) => layer.id === id)) || null;

export function addLayer(design: Design, layer: Layer): Design {
  return { ...design, layers: [...design.layers, layer] };
}

export function updateLayer(
  design: Design,
  id: string,
  patch: LayerPatch,
): Design {
  let changed = false;
  const layers = design.layers.map((layer) => {
    if (layer.id !== id) return layer;
    changed = true;
    return { ...layer, ...patch } as Layer;
  });
  return changed ? { ...design, layers } : design;
}

export function removeLayer(design: Design, id: string): Design {
  const layers = design.layers.filter((layer) => layer.id !== id);
  return layers.length === design.layers.length
    ? design
    : { ...design, layers };
}

/** A copy of the layer, offset a little, right above it. */
export function duplicateLayer(
  design: Design,
  id: string,
): [Design, string | null] {
  const index = design.layers.findIndex((layer) => layer.id === id);
  if (index < 0) return [design, null];
  const source = design.layers[index];
  const offset = Math.max(
    8,
    Math.round(Math.min(design.width, design.height) / 50),
  );
  const copy = {
    ...source,
    id: newId(design, source.type),
    name: source.name,
    x: source.x + offset,
    y: source.y + offset,
    locked: false,
  } as Layer;
  const layers = [...design.layers];
  layers.splice(index + 1, 0, copy);
  return [{ ...design, layers }, copy.id];
}

/** Where a layer goes in the stack: a step, an end, or an index (0 = bottom). */
export type ReorderTarget = 'up' | 'down' | 'top' | 'bottom' | number;

/** The index a layer moves to, bottom first. */
export function reorderIndex(
  design: Design,
  index: number,
  target: ReorderTarget,
): number {
  const last = design.layers.length - 1;
  if (typeof target === 'number') return Math.max(0, Math.min(last, target));
  return {
    up: Math.min(last, index + 1),
    down: Math.max(0, index - 1),
    top: last,
    bottom: 0,
  }[target];
}

/** Moves a layer in the stack; `up` is towards the top (drawn later). */
export function reorderLayer(
  design: Design,
  id: string,
  target: ReorderTarget,
): Design {
  const index = design.layers.findIndex((layer) => layer.id === id);
  if (index < 0) return design;
  const to = reorderIndex(design, index, target);
  if (to === index) return design;
  const layers = [...design.layers];
  const [layer] = layers.splice(index, 1);
  layers.splice(to, 0, layer);
  return { ...design, layers };
}

export function updateCanvas(
  design: Design,
  patch: Partial<Pick<Design, 'width' | 'height' | 'background'>>,
): Design {
  return { ...design, ...patch };
}

/**
 * The canvas cut or grown to the box around the visible layers, which move
 * with it so they stay where they are in the picture.
 */
export function fitCanvasToLayers(design: Design): Design {
  const boxes = design.layers
    .filter((layer) => layer.visible !== false)
    .map((layer) => boundingBox(layer, layer.rotation));
  if (!boxes.length) return design;
  const left = Math.floor(Math.min(...boxes.map((box) => box.x)));
  const top = Math.floor(Math.min(...boxes.map((box) => box.y)));
  const right = Math.ceil(Math.max(...boxes.map((box) => box.x + box.width)));
  const bottom = Math.ceil(Math.max(...boxes.map((box) => box.y + box.height)));
  const width = Math.max(1, right - left);
  const height = Math.max(1, bottom - top);
  if (!left && !top && width === design.width && height === design.height)
    return design;
  return {
    ...design,
    width,
    height,
    layers: design.layers.map(
      (layer) => ({ ...layer, x: layer.x - left, y: layer.y - top }) as Layer,
    ),
  };
}

/** Whether the layer is the only one, and covers the canvas exactly. */
export const isWholeCanvas = (design: Design, layer: Layer) =>
  design.layers.length === 1 &&
  !layer.rotation &&
  Math.abs(layer.x) < 0.5 &&
  Math.abs(layer.y) < 0.5 &&
  Math.abs(layer.width - design.width) < 0.5 &&
  Math.abs(layer.height - design.height) < 0.5;

/** The position of a layer counted from the top, starting at 1. */
export const stackPosition = (design: Design, id: string) =>
  design.layers.length - design.layers.findIndex((layer) => layer.id === id);
