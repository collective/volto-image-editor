/**
 * The design document: a canvas and the layers drawn on it, bottom first.
 *
 * It follows `schema.json`, which the backend validates against. Coordinates
 * and sizes are canvas pixels; rotation is in degrees, clockwise, around the
 * layer's center.
 */

/** `#rrggbb` or `#rrggbbaa`. */
export type Color = string;

export type LayerType = 'image' | 'text' | 'shape';

export interface BaseLayer {
  id: string;
  type: LayerType;
  name?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation?: number;
  opacity?: number;
  visible?: boolean;
  locked?: boolean;
}

/** Adjustments in percent (hue in degrees, blur in canvas pixels). */
export interface ImageFilters {
  brightness?: number;
  contrast?: number;
  saturation?: number;
  hue?: number;
  blur?: number;
  smooth?: number;
}

/** The part of the source shown, as fractions of its width and height. */
export interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type ImageMask = 'none' | 'rounded' | 'circle';

export interface ImageLayer extends BaseLayer {
  type: 'image';
  /** A data URL, an `asset:<sha256>` reference, or a URL. */
  src: string;
  /** The source before its background was removed. */
  originalSrc?: string;
  /** A PNG or WebP image whose alpha channel says which parts of `src` are visible. */
  alphaMask?: string;
  crop?: Crop;
  flipX?: boolean;
  flipY?: boolean;
  mask?: ImageMask;
  radius?: number;
  filters?: ImageFilters;
}

export type TextAlign = 'left' | 'center' | 'right';

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: string;
  fontFamily?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  color?: Color;
  highlight?: Color | null;
  align?: TextAlign;
  lineHeight?: number;
}

export type ShapeKind =
  | 'rectangle'
  | 'ellipse'
  | 'triangle'
  | 'arrow'
  | 'line'
  | 'star';

export interface ShapeLayer extends BaseLayer {
  type: 'shape';
  shape: ShapeKind;
  fill?: Color | null;
  stroke?: Color | null;
  strokeWidth?: number;
  radius?: number;
}

export type Layer = ImageLayer | TextLayer | ShapeLayer;

/** A change to a layer, whatever its type. */
export type LayerPatch = Partial<
  Omit<ImageLayer, 'type' | 'id'> &
    Omit<TextLayer, 'type' | 'id'> &
    Omit<ShapeLayer, 'type' | 'id'>
>;

export interface Design {
  version: 1;
  width: number;
  height: number;
  /** The canvas color, or `null` for a transparent canvas. */
  background?: Color | null;
  layers: Layer[];
}

export type ExportFormat =
  | 'auto'
  | 'image/png'
  | 'image/jpeg'
  | 'image/webp'
  | 'image/gif';

export interface CanvasPreset {
  label: string;
  width: number;
  height: number;
}

/** What a site lets editors do, and the editor's own tuning. */
export interface EditorSettings {
  /** Longest side, in pixels, of a canvas or an imported image. */
  maxCanvasSize: number;
  exportFormat: ExportFormat;
  /** 1 to 100, for JPEG and WebP. */
  exportQuality: number;
  canvasPresets: CanvasPreset[];
  /** CSS font-family values offered for text. */
  fonts: string[];
  /** Colors offered first by the color pickers, such as the site's palette. */
  colors: string[];
  /** Largest image, in bytes, the editor sends to the server. */
  maxAssetSize: number;
  zoomSteps: number[];
  /** Arrow keys move the selection this far; with Shift, `bigNudge`. */
  nudge: number;
  bigNudge: number;
  /** Screen pixels within which a moved layer snaps to a guide. */
  snapTolerance: number;
  /** The tools shown; hosts and sites can turn some off. */
  tools: {
    images: boolean;
    text: boolean;
    shapes: boolean;
    crop: boolean;
    filters: boolean;
    backgroundRemoval: boolean;
  };
}

/** Settings as hosts give them: any of them, and any of the tools. */
export type EditorSettingsInput = Partial<Omit<EditorSettings, 'tools'>> & {
  tools?: Partial<EditorSettings['tools']>;
};

export interface ImageSearchResult {
  /** A stable key, such as the item's UID. */
  id: string;
  title: string;
  /** The URL loaded into the design. */
  url: string;
  /** A smaller image for the results list. */
  thumbnail?: string;
}

/** What the host provides; every service is optional. */
export interface EditorServices {
  /** Returns the image without its background, as a data URL. */
  removeBackground?: (dataUrl: string) => Promise<string>;
  /** Finds images of the site to add as layers. */
  searchImages?: (
    query: string,
    signal?: AbortSignal,
  ) => Promise<ImageSearchResult[]>;
  /** Maps a stored source to a URL the browser can load. */
  resolveUrl?: (src: string) => string;
}

export interface SaveResult {
  /** The flattened image. */
  dataUrl: string;
  contentType: string;
  width: number;
  height: number;
  /** The layers, to edit the image again. */
  design: Design;
}
