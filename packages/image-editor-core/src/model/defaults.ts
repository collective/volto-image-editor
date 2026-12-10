import type {
  Design,
  EditorSettings,
  EditorSettingsInput,
  ImageLayer,
  Layer,
  ShapeKind,
  ShapeLayer,
  TextLayer,
} from './types';

export const DEFAULT_SETTINGS: EditorSettings = {
  maxCanvasSize: 4096,
  exportFormat: 'auto',
  exportQuality: 92,
  canvasPresets: [
    { label: 'Square', width: 1080, height: 1080 },
    { label: 'Landscape 16:9', width: 1920, height: 1080 },
    { label: 'Portrait 4:5', width: 1080, height: 1350 },
    { label: 'Story 9:16', width: 1080, height: 1920 },
    { label: 'Banner', width: 1500, height: 500 },
    { label: 'Open Graph', width: 1200, height: 630 },
  ],
  fonts: [
    'system-ui, sans-serif',
    'Georgia, serif',
    '"Courier New", monospace',
    'Arial, Helvetica, sans-serif',
    '"Times New Roman", serif',
  ],
  // Plone's blue, Volto's grays, and a few strong colors.
  colors: [
    '#000000',
    '#1f2328',
    '#5c6370',
    '#d0d4da',
    '#ffffff',
    '#007eb1',
    '#0a5ca8',
    '#69d2e7',
    '#2e8540',
    '#f29f05',
    '#e0367a',
    '#b3261e',
    '#6f42c1',
    '#8a1538',
  ],
  maxAssetSize: 15 * 1024 * 1024,
  zoomSteps: [0.1, 0.17, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.5, 2, 3, 4],
  nudge: 1,
  bigNudge: 10,
  snapTolerance: 6,
  tools: {
    images: true,
    text: true,
    shapes: true,
    crop: true,
    filters: true,
    backgroundRemoval: true,
  },
};

/** The settings, with a partial override from the host or the site. */
/** The entries of an object that have a value. */
const defined = <T extends object>(input: T | undefined): Partial<T> =>
  Object.fromEntries(
    Object.entries(input ?? {}).filter(([, value]) => value !== undefined),
  ) as Partial<T>;

export function mergeSettings(
  ...overrides: Array<EditorSettingsInput | undefined | null>
): EditorSettings {
  let settings = DEFAULT_SETTINGS;
  for (const override of overrides) {
    if (!override) continue;
    // A setting given as `undefined` keeps the value before it, as a host's
    // settings leave out what the site doesn't set.
    settings = {
      ...settings,
      ...defined(override),
      tools: { ...settings.tools, ...defined(override.tools) },
    };
  }
  return settings;
}

export function emptyDesign(width = 1080, height = 1080): Design {
  return { version: 1, width, height, background: '#ffffff', layers: [] };
}

let counter = 0;

/** A short id, unique within a design. */
export function newId(design: Design, prefix = 'layer'): string {
  const taken = new Set(design.layers.map((layer) => layer.id));
  let id: string;
  do {
    counter += 1;
    id = `${prefix}-${Date.now().toString(36)}${counter.toString(36)}`;
  } while (taken.has(id));
  return id;
}

/** The largest size of `width`×`height` that fits in `box`, keeping its ratio. */
export function fitSize(
  width: number,
  height: number,
  boxWidth: number,
  boxHeight: number,
): { width: number; height: number } {
  const scale = Math.min(boxWidth / width, boxHeight / height);
  return { width: width * scale, height: height * scale };
}

/** An image layer centered on the canvas, at most `share` of its size. */
export function newImageLayer(
  design: Design,
  src: string,
  natural: { width: number; height: number },
  share = 0.8,
): ImageLayer {
  const size =
    natural.width <= design.width * share &&
    natural.height <= design.height * share
      ? natural
      : fitSize(
          natural.width,
          natural.height,
          design.width * share,
          design.height * share,
        );
  return {
    id: newId(design, 'image'),
    type: 'image',
    x: Math.round((design.width - size.width) / 2),
    y: Math.round((design.height - size.height) / 2),
    width: Math.round(size.width),
    height: Math.round(size.height),
    src,
  };
}

/** The image that fills the canvas, as the design of an existing image. */
export function designFromImage(
  src: string,
  natural: { width: number; height: number },
  maxSize: number,
): Design {
  const size =
    Math.max(natural.width, natural.height) > maxSize
      ? fitSize(natural.width, natural.height, maxSize, maxSize)
      : natural;
  const width = Math.max(1, Math.round(size.width));
  const height = Math.max(1, Math.round(size.height));
  return {
    version: 1,
    width,
    height,
    background: null,
    layers: [{ id: 'image', type: 'image', x: 0, y: 0, width, height, src }],
  };
}

export function newTextLayer(
  design: Design,
  text: string,
  fontFamily: string,
): TextLayer {
  const fontSize = Math.max(12, Math.round(design.width / 16));
  const width = Math.round(design.width * 0.6);
  const height = Math.round(fontSize * 1.2);
  return {
    id: newId(design, 'text'),
    type: 'text',
    x: Math.round((design.width - width) / 2),
    y: Math.round((design.height - height) / 2),
    width,
    height,
    text,
    fontFamily,
    fontSize,
    color: '#1f2328',
    align: 'center',
    lineHeight: 1.2,
  };
}

export function newShapeLayer(design: Design, shape: ShapeKind): ShapeLayer {
  const side = Math.round(Math.min(design.width, design.height) / 4);
  const width = shape === 'arrow' || shape === 'line' ? side * 2 : side;
  const height = shape === 'line' ? Math.max(4, Math.round(side / 20)) : side;
  return {
    id: newId(design, 'shape'),
    type: 'shape',
    shape,
    x: Math.round((design.width - width) / 2),
    y: Math.round((design.height - height) / 2),
    width,
    height,
    fill: shape === 'line' ? null : '#007eb1',
    stroke: shape === 'line' ? '#1f2328' : null,
    strokeWidth: shape === 'line' ? height : 0,
    radius: 0,
  };
}

export const isVisible = (layer: Layer) => layer.visible !== false;
export const isLocked = (layer: Layer) => layer.locked === true;
