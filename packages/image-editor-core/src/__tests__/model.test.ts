import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETTINGS,
  designFromImage,
  emptyDesign,
  mergeSettings,
  newImageLayer,
  newShapeLayer,
  newTextLayer,
} from '../model/defaults';
import { editorReducer, initEditor, nextZoom } from '../model/editorState';
import {
  boundingBox,
  clampCrop,
  fitCropRatio,
  normalizeAngle,
  rectForCrop,
  resizeCrop,
  resizeRect,
  snapMove,
} from '../model/geometry';
import {
  initHistory,
  pushHistory,
  redo,
  sealHistory,
  undo,
} from '../model/history';
import {
  duplicateLayer,
  reorderLayer,
  stackPosition,
  updateLayer,
} from '../model/ops';
import type { Design, ImageLayer } from '../model/types';

const close = (value: number, expected: number) =>
  expect(value).toBeCloseTo(expected, 5);

describe('geometry', () => {
  it('resizes from a corner and keeps the opposite corner in place', () => {
    const rect = resizeRect({ x: 0, y: 0, width: 100, height: 50 }, 0, 'se', {
      x: 20,
      y: 10,
    });
    expect(rect).toEqual({ x: 0, y: 0, width: 120, height: 60 });
    const west = resizeRect({ x: 0, y: 0, width: 100, height: 50 }, 0, 'w', {
      x: 20,
      y: 99,
    });
    expect(west).toEqual({ x: 20, y: 0, width: 80, height: 50 });
  });

  it('keeps the proportions from a corner when asked', () => {
    const rect = resizeRect(
      { x: 0, y: 0, width: 100, height: 50 },
      0,
      'se',
      { x: 100, y: 0 },
      true,
    );
    expect(rect.width / rect.height).toBe(2);
    expect(rect.width).toBe(200);
  });

  it('resizes a rotated rectangle along its own axes', () => {
    // Rotated by 90°, dragging the east handle down widens it.
    const rect = resizeRect({ x: 0, y: 0, width: 100, height: 50 }, 90, 'e', {
      x: 0,
      y: 30,
    });
    close(rect.width, 130);
    close(rect.height, 50);
    // The west edge, now on top, stays put: the center moves down by 15.
    close(rect.y + rect.height / 2, 25 + 15);
  });

  it('normalizes angles and boxes rotated rectangles', () => {
    expect(normalizeAngle(270)).toBe(-90);
    expect(normalizeAngle(-180)).toBe(180);
    const box = boundingBox({ x: 0, y: 0, width: 100, height: 50 }, 90);
    close(box.width, 50);
    close(box.height, 100);
  });

  it('snaps to the canvas center and other layers', () => {
    const design: Design = {
      ...emptyDesign(1000, 1000),
      layers: [
        {
          id: 'a',
          type: 'shape',
          shape: 'rectangle',
          x: 100,
          y: 100,
          width: 100,
          height: 100,
        },
      ],
    };
    const snap = snapMove(
      { x: 447, y: 203, width: 100, height: 100 },
      design,
      'b',
      5,
    );
    expect(snap.dx).toBe(3);
    expect(snap.guides.vertical).toEqual([500]);
    expect(snap.dy).toBe(-3);
    expect(snap.guides.horizontal).toEqual([200]);
  });

  it('keeps crops inside the image and in a ratio', () => {
    expect(clampCrop({ x: 0.9, y: -1, width: 0.5, height: 2 })).toEqual({
      x: 0.5,
      y: 0,
      width: 0.5,
      height: 1,
    });
    // A square in a 2:1 image is half its width.
    const square = fitCropRatio({ x: 0, y: 0, width: 1, height: 1 }, 1, 2);
    close(square.width, 0.5);
    close(square.x, 0.25);
    const resized = resizeCrop(
      { x: 0, y: 0, width: 0.5, height: 0.5 },
      'se',
      { x: 0.25, y: 0.1 },
      null,
      1,
    );
    close(resized.width, 0.75);
    close(resized.height, 0.6);
  });

  it('moves the frame, not the image, when cropping', () => {
    const rect = rectForCrop(
      { x: 0, y: 0, width: 200, height: 100 },
      { x: 0, y: 0, width: 1, height: 1 },
      { x: 0.5, y: 0, width: 0.5, height: 0.5 },
    );
    expect(rect).toEqual({ x: 100, y: 0, width: 100, height: 50 });
  });
});

describe('history', () => {
  it('undoes and redoes, and merges changes with the same key', () => {
    let history = initHistory(1);
    history = pushHistory(history, 2, 'drag');
    history = pushHistory(history, 3, 'drag');
    expect(history.past).toEqual([1]);
    history = sealHistory(history);
    history = pushHistory(history, 4, 'drag');
    expect(history.past).toEqual([1, 3]);
    history = undo(history);
    expect(history.present).toBe(3);
    history = redo(history);
    expect(history.present).toBe(4);
    expect(redo(history)).toBe(history);
  });
});

describe('layers', () => {
  const design = emptyDesign(1000, 500);

  it('creates layers that fit the canvas', () => {
    const image = newImageLayer(design, 'data:x', {
      width: 4000,
      height: 1000,
    });
    expect(image.width).toBe(800);
    expect(image.height).toBe(200);
    expect(image.x).toBe(100);
    const text = newTextLayer(design, 'Hi', 'serif');
    expect(text.fontFamily).toBe('serif');
    const line = newShapeLayer(design, 'line');
    expect(line.fill).toBeNull();
    expect(line.stroke).toBeTruthy();
  });

  it('starts a design from an image, scaled to the limit', () => {
    const start = designFromImage('img', { width: 8000, height: 4000 }, 4000);
    expect([start.width, start.height]).toEqual([4000, 2000]);
    expect(start.layers[0]).toMatchObject({
      type: 'image',
      width: 4000,
      height: 2000,
      src: 'img',
    });
  });

  it('duplicates, reorders and counts layers from the top', () => {
    let next: Design = {
      ...design,
      layers: [newShapeLayer(design, 'star'), newShapeLayer(design, 'ellipse')],
    };
    const [first, second] = next.layers;
    const [copied, copy] = duplicateLayer(next, first.id);
    expect(copied.layers.map((layer) => layer.id)).toEqual([
      first.id,
      copy,
      second.id,
    ]);
    next = reorderLayer(next, first.id, 'top');
    expect(next.layers[1].id).toBe(first.id);
    expect(stackPosition(next, first.id)).toBe(1);
    expect(reorderLayer(next, first.id, 'up')).toBe(next);
    expect(updateLayer(next, 'missing', { x: 1 })).toBe(next);
  });

  it('merges settings, tools included', () => {
    const settings = mergeSettings({ tools: { crop: false } }, null, {
      maxCanvasSize: 10,
    });
    expect(settings.tools.crop).toBe(false);
    expect(settings.tools.text).toBe(true);
    expect(settings.maxCanvasSize).toBe(10);
  });

  it('keeps a setting given as undefined', () => {
    const settings = mergeSettings({
      fonts: undefined,
      tools: { crop: undefined },
    });
    expect(settings.fonts).toEqual(DEFAULT_SETTINGS.fonts);
    expect(settings.tools.crop).toBe(true);
  });
});

describe('editor state', () => {
  const image: ImageLayer = {
    id: 'img',
    type: 'image',
    x: 0,
    y: 0,
    width: 200,
    height: 100,
    src: 'a',
  };
  const start = () => initEditor({ ...emptyDesign(200, 100), layers: [image] });

  it('crops an image layer and undoes it in one step', () => {
    let state = editorReducer(start(), { type: 'startCrop', id: 'img' });
    expect(state.crop?.draft).toEqual({ x: 0, y: 0, width: 1, height: 1 });
    state = editorReducer(state, {
      type: 'cropDraft',
      draft: { x: 0.5, y: 0.5, width: 0.5, height: 0.5 },
    });
    state = editorReducer(state, { type: 'applyCrop' });
    expect(state.crop).toBeNull();
    expect(state.history.present.width).toBe(100);
    expect(state.history.present.layers[0]).toMatchObject({
      x: 0,
      y: 0,
      width: 100,
      height: 50,
      crop: { x: 0.5, y: 0.5, width: 0.5, height: 0.5 },
    });
    state = editorReducer(state, { type: 'undo' });
    expect(state.history.present.layers[0]).toEqual(image);
  });

  it('crops the canvas with the picture when it is all there is', () => {
    let state = editorReducer(start(), { type: 'startCrop', id: 'img' });
    state = editorReducer(state, {
      type: 'cropDraft',
      draft: { x: 0.25, y: 0, width: 0.5, height: 1 },
    });
    state = editorReducer(state, { type: 'applyCrop' });
    const design = state.history.present;
    expect([design.width, design.height]).toEqual([100, 100]);
    expect(design.layers[0]).toMatchObject({
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    });
  });

  it('fits the canvas to the layers on demand', () => {
    let state = initEditor({
      ...emptyDesign(500, 500),
      layers: [
        {
          id: 'a',
          type: 'shape',
          shape: 'star',
          x: 100,
          y: 50,
          width: 50,
          height: 50,
        },
        {
          id: 'b',
          type: 'shape',
          shape: 'star',
          x: 300,
          y: 200,
          width: 20,
          height: 20,
          visible: false,
        },
      ],
    });
    state = editorReducer(state, { type: 'fitCanvas' });
    const design = state.history.present;
    expect([design.width, design.height]).toEqual([50, 50]);
    expect(design.layers[0]).toMatchObject({ x: 0, y: 0 });
    expect(design.layers[1]).toMatchObject({ x: 200, y: 150 });
  });

  it('crops flipped images in the image’s own coordinates', () => {
    let state = initEditor({
      ...emptyDesign(200, 100),
      layers: [{ ...image, flipX: true }],
    });
    state = editorReducer(state, { type: 'startCrop', id: 'img' });
    state = editorReducer(state, {
      type: 'cropDraft',
      draft: { x: 0, y: 0, width: 0.25, height: 1 },
    });
    state = editorReducer(state, { type: 'applyCrop' });
    expect(state.history.present.layers[0]).toMatchObject({
      x: 0,
      width: 50,
      crop: { x: 0.75, width: 0.25 },
    });
  });

  it('nudges into one undo step, and does not move locked layers', () => {
    let state = editorReducer(start(), {
      type: 'nudge',
      id: 'img',
      dx: 1,
      dy: 0,
    });
    state = editorReducer(state, { type: 'nudge', id: 'img', dx: 1, dy: 0 });
    expect(state.history.present.layers[0].x).toBe(2);
    expect(state.history.past).toHaveLength(1);
    state = editorReducer(state, {
      type: 'update',
      id: 'img',
      patch: { locked: true },
    });
    expect(
      editorReducer(state, { type: 'nudge', id: 'img', dx: 5, dy: 0 }),
    ).toBe(state);
  });

  it('keeps text layers as tall as their lines', () => {
    const text = newTextLayer(emptyDesign(), 'one', 'serif');
    let state = editorReducer(start(), {
      type: 'add',
      layer: { ...text, fontSize: 10, lineHeight: 1 },
    });
    state = editorReducer(state, {
      type: 'update',
      id: text.id,
      patch: { text: 'one\ntwo\nthree' },
    });
    expect(state.history.present.layers[1].height).toBe(30);
  });

  it('forgets a removed selection, and steps the zoom', () => {
    let state = editorReducer(start(), { type: 'select', id: 'img' });
    state = editorReducer(state, { type: 'remove', id: 'img' });
    expect(state.selection).toBeNull();
    expect(nextZoom([0.5, 1, 2], 1, 1)).toBe(2);
    expect(nextZoom([0.5, 1, 2], 0.7, -1)).toBe(0.5);
    expect(nextZoom([0.5, 1, 2], 2, 1)).toBe(2);
  });
});
