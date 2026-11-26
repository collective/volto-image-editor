import { layoutText } from '../render/text';
import {
  FULL_CROP,
  clampCrop,
  displayCrop,
  rectForCrop,
  sourceCrop,
} from './geometry';
import { initHistory, pushHistory, redo, sealHistory, undo } from './history';
import type { History } from './history';
import {
  addLayer,
  duplicateLayer,
  findLayer,
  fitCanvasToLayers,
  isWholeCanvas,
  removeLayer,
  reorderLayer,
  updateCanvas,
  updateLayer,
} from './ops';
import type { ReorderTarget } from './ops';
import type { Crop, Design, ImageLayer, Layer, LayerPatch } from './types';

export interface CropSession {
  id: string;
  /** The frame, as fractions of the image as shown (after flipping). */
  draft: Crop;
  /** Width / height in image pixels, or null for a free frame. */
  ratio: number | null;
}

export type MaskTool =
  | 'wandErase'
  | 'wandRestore'
  | 'brushErase'
  | 'brushRestore';

export type MaskBrushShape = 'circle' | 'square';

export interface MaskSession {
  id: string;
  tool: MaskTool;
  /** Color tolerance for the magic wand (0–100). */
  tolerance: number;
  /** Brush radius in natural image pixels (1–150). */
  brushSize: number;
  brushShape: MaskBrushShape;
}

export interface EditorState {
  history: History<Design>;
  selection: string | null;
  zoom: number;
  crop: CropSession | null;
  maskEdit: MaskSession | null;
}

export type EditorAction =
  | { type: 'select'; id: string | null }
  | { type: 'add'; layer: Layer }
  | { type: 'update'; id: string; patch: LayerPatch; key?: string }
  | {
      type: 'canvas';
      patch: Partial<Pick<Design, 'width' | 'height' | 'background'>>;
      key?: string;
    }
  | { type: 'remove'; id: string }
  | { type: 'duplicate'; id: string }
  | { type: 'reorder'; id: string; target: ReorderTarget }
  | { type: 'nudge'; id: string; dx: number; dy: number }
  | { type: 'fitCanvas' }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'seal' }
  | { type: 'zoom'; zoom: number }
  | { type: 'startCrop'; id: string }
  | { type: 'cropDraft'; draft: Crop }
  | { type: 'cropRatio'; ratio: number | null; draft: Crop }
  | { type: 'applyCrop' }
  | { type: 'cancelCrop' }
  | { type: 'startMask'; id: string; tool?: MaskTool }
  | { type: 'maskOptions'; patch: Partial<Omit<MaskSession, 'id'>> }
  | { type: 'endMask' }
  | { type: 'reset'; design: Design };

export function initEditor(design: Design, zoom = 1): EditorState {
  return {
    history: initHistory(design),
    selection: null,
    zoom,
    crop: null,
    maskEdit: null,
  };
}

const TEXT_LAYOUT_KEYS = [
  'text',
  'width',
  'fontSize',
  'fontFamily',
  'bold',
  'italic',
  'lineHeight',
];

/** A text layer is as tall as its lines. */
function fitText(design: Design, id: string, patch: LayerPatch): Design {
  const layer = findLayer(design, id);
  if (layer?.type !== 'text') return design;
  if (!Object.keys(patch).some((key) => TEXT_LAYOUT_KEYS.includes(key)))
    return design;
  const height = Math.ceil(layoutText(layer).height);
  return height === layer.height ? design : updateLayer(design, id, { height });
}

const change = (state: EditorState, next: Design, key?: string | null) => ({
  ...state,
  history: pushHistory(state.history, next, key ?? null),
});

const keepSelection = (design: Design, selection: string | null) =>
  findLayer(design, selection) ? selection : null;

export function editorReducer(
  state: EditorState,
  action: EditorAction,
): EditorState {
  const design = state.history.present;
  switch (action.type) {
    case 'select':
      return state.selection === action.id && !state.history.key
        ? state
        : {
            ...state,
            selection: action.id,
            maskEdit:
              state.maskEdit && state.maskEdit.id === action.id
                ? state.maskEdit
                : null,
            history: sealHistory(state.history),
          };
    case 'add':
      return {
        ...change(
          state,
          fitText(addLayer(design, action.layer), action.layer.id, {
            text: '',
          }),
        ),
        selection: action.layer.id,
        maskEdit: null,
      };
    case 'update': {
      const next = fitText(
        updateLayer(design, action.id, action.patch),
        action.id,
        action.patch,
      );
      return change(state, next, action.key);
    }
    case 'canvas':
      return change(state, updateCanvas(design, action.patch), action.key);
    case 'remove':
      return {
        ...change(state, removeLayer(design, action.id)),
        selection: state.selection === action.id ? null : state.selection,
        crop: state.crop?.id === action.id ? null : state.crop,
        maskEdit: state.maskEdit?.id === action.id ? null : state.maskEdit,
      };
    case 'duplicate': {
      const [next, copy] = duplicateLayer(design, action.id);
      return copy ? { ...change(state, next), selection: copy } : state;
    }
    case 'reorder':
      return change(state, reorderLayer(design, action.id, action.target));
    case 'nudge': {
      const layer = findLayer(design, action.id);
      if (!layer || layer.locked) return state;
      return change(
        state,
        updateLayer(design, action.id, {
          x: layer.x + action.dx,
          y: layer.y + action.dy,
        }),
        `nudge:${action.id}`,
      );
    }
    case 'undo': {
      const history = undo(state.history);
      return {
        ...state,
        history,
        crop: null,
        maskEdit:
          state.maskEdit && findLayer(history.present, state.maskEdit.id)
            ? state.maskEdit
            : null,
        selection: keepSelection(history.present, state.selection),
      };
    }
    case 'redo': {
      const history = redo(state.history);
      return {
        ...state,
        history,
        crop: null,
        maskEdit:
          state.maskEdit && findLayer(history.present, state.maskEdit.id)
            ? state.maskEdit
            : null,
        selection: keepSelection(history.present, state.selection),
      };
    }
    case 'seal':
      return { ...state, history: sealHistory(state.history) };
    case 'zoom':
      return { ...state, zoom: action.zoom };
    case 'startCrop': {
      const layer = findLayer(design, action.id);
      if (layer?.type !== 'image' || layer.locked) return state;
      return {
        ...state,
        selection: layer.id,
        maskEdit: null,
        history: sealHistory(state.history),
        crop: {
          id: layer.id,
          draft: displayCrop(layer.crop ?? FULL_CROP, layer.flipX, layer.flipY),
          ratio: null,
        },
      };
    }
    case 'cropDraft':
      return state.crop
        ? { ...state, crop: { ...state.crop, draft: clampCrop(action.draft) } }
        : state;
    case 'cropRatio':
      return state.crop
        ? {
            ...state,
            crop: {
              ...state.crop,
              ratio: action.ratio,
              draft: clampCrop(action.draft),
            },
          }
        : state;
    case 'applyCrop': {
      if (!state.crop) return state;
      const layer = findLayer(design, state.crop.id) as ImageLayer | null;
      if (!layer) return { ...state, crop: null };
      const from = displayCrop(
        layer.crop ?? FULL_CROP,
        layer.flipX,
        layer.flipY,
      );
      const to = state.crop.draft;
      const rect = rectForCrop(layer, from, to);
      const crop = sourceCrop(to, layer.flipX, layer.flipY);
      const full =
        crop.x <= 0.0001 &&
        crop.y <= 0.0001 &&
        crop.width >= 0.9999 &&
        crop.height >= 0.9999;
      let next = updateLayer(design, layer.id, {
        ...rect,
        crop: full ? undefined : crop,
      });
      // Cropping the picture itself crops the canvas with it, as a crop
      // tool does when there is nothing else on the canvas.
      if (isWholeCanvas(design, layer)) next = fitCanvasToLayers(next);
      return { ...change(state, next), crop: null };
    }
    case 'fitCanvas':
      return change(state, fitCanvasToLayers(design));
    case 'cancelCrop':
      return { ...state, crop: null };
    case 'startMask': {
      const layer = findLayer(design, action.id);
      if (layer?.type !== 'image' || layer.locked) return state;
      return {
        ...state,
        selection: layer.id,
        crop: null,
        history: sealHistory(state.history),
        maskEdit: {
          id: layer.id,
          tool: action.tool ?? state.maskEdit?.tool ?? 'wandErase',
          tolerance: state.maskEdit?.tolerance ?? 24,
          brushSize: state.maskEdit?.brushSize ?? 20,
          brushShape: state.maskEdit?.brushShape ?? 'circle',
        },
      };
    }
    case 'maskOptions':
      return state.maskEdit
        ? { ...state, maskEdit: { ...state.maskEdit, ...action.patch } }
        : state;
    case 'endMask':
      return { ...state, maskEdit: null };
    case 'reset':
      return initEditor(action.design, state.zoom);
    default:
      return state;
  }
}

/** The next zoom step in a direction. */
export function nextZoom(steps: number[], zoom: number, direction: 1 | -1) {
  if (direction > 0) return steps.find((step) => step > zoom + 0.001) ?? zoom;
  return [...steps].reverse().find((step) => step < zoom - 0.001) ?? zoom;
}
