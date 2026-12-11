import { FULL_CROP } from '../model/geometry';
import type {
  Design,
  ExportFormat,
  ImageLayer,
  Layer,
  ShapeLayer,
  TextLayer,
} from '../model/types';
import {
  applyMatrix,
  cssFilter,
  filterMatrix,
  hasCssFilters,
  supportsCanvasFilter,
} from './filters';
import { isGifBytes, isGifSource } from './gifDetect';
import type { DecodedGif, GifFrame } from './gif';
import { loadImage } from './images';
import { shapePaint, shapePath } from './shapes';
import { applySmooth } from './smooth';
import { decorationOffsets, fontOf, layoutText, textDefaults } from './text';

/** The GIF codec, loaded the first time a GIF is decoded or written. */
const gifCodec = () => import('./gif');

type Ctx = CanvasRenderingContext2D;

export interface RenderOptions {
  /** Maps a stored source to a URL the browser can load. */
  resolveUrl?: (src: string) => string;
  /** Output pixels per canvas pixel. */
  scale?: number;
  /** Paint this behind a transparent canvas (JPEG has no transparency). */
  matte?: string | null;
  /** Per-layer bitmap overrides (used when rendering individual GIF frames). */
  frameOverrides?: Map<string, HTMLCanvasElement>;
}

function maskPath(layer: ImageLayer): Path2D | null {
  const { width: w, height: h } = layer;
  if (layer.mask === 'circle') return new Path2D(shapePath('ellipse', w, h));
  if (layer.mask === 'rounded' && layer.radius)
    return new Path2D(shapePath('rectangle', w, h, layer.radius));
  return null;
}

async function drawImageLayer(
  ctx: Ctx,
  layer: ImageLayer,
  options: RenderOptions,
) {
  const override = options.frameOverrides?.get(layer.id);
  const url = options.resolveUrl ? options.resolveUrl(layer.src) : layer.src;
  const image: HTMLImageElement | HTMLCanvasElement =
    override ?? (await loadImage(url));
  const crop = layer.crop ?? FULL_CROP;
  const nw =
    image instanceof HTMLCanvasElement ? image.width : image.naturalWidth;
  const nh =
    image instanceof HTMLCanvasElement ? image.height : image.naturalHeight;
  const { width: w, height: h } = layer;
  const mask = maskPath(layer);
  if (mask) {
    ctx.translate(-w / 2, -h / 2);
    ctx.clip(mask);
    ctx.translate(w / 2, h / 2);
  }
  ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);

  const scale = options.scale ?? 1;
  const source = [
    crop.x * nw,
    crop.y * nh,
    crop.width * nw,
    crop.height * nh,
  ] as const;

  let drawable: HTMLImageElement | HTMLCanvasElement = image;
  let srcRect: readonly [number, number, number, number] = source;

  if (layer.alphaMask) {
    const maskUrl = options.resolveUrl
      ? options.resolveUrl(layer.alphaMask)
      : layer.alphaMask;
    const maskImage = await loadImage(maskUrl);
    const mw = maskImage.naturalWidth || nw;
    const mh = maskImage.naturalHeight || nh;
    const temp = document.createElement('canvas');
    temp.width = Math.max(1, Math.round(w * scale));
    temp.height = Math.max(1, Math.round(h * scale));
    const own = temp.getContext('2d');
    if (own) {
      own.imageSmoothingQuality = 'high';
      own.drawImage(image, ...source, 0, 0, temp.width, temp.height);
      own.globalCompositeOperation = 'destination-in';
      own.drawImage(
        maskImage,
        crop.x * mw,
        crop.y * mh,
        crop.width * mw,
        crop.height * mh,
        0,
        0,
        temp.width,
        temp.height,
      );
      drawable = temp;
      srcRect = [0, 0, temp.width, temp.height];
    }
  }

  const smooth = layer.filters?.smooth ?? 0;
  if (smooth > 0) {
    const temp = document.createElement('canvas');
    temp.width = Math.max(1, Math.round(w * scale));
    temp.height = Math.max(1, Math.round(h * scale));
    const own = temp.getContext('2d');
    if (own) {
      own.imageSmoothingQuality = 'high';
      own.drawImage(drawable, ...srcRect, 0, 0, temp.width, temp.height);
      const pixels = own.getImageData(0, 0, temp.width, temp.height);
      applySmooth(pixels.data, temp.width, temp.height, smooth, scale);
      own.putImageData(pixels, 0, 0);
      drawable = temp;
      srcRect = [0, 0, temp.width, temp.height];
    }
  }

  if (!hasCssFilters(layer.filters)) {
    ctx.drawImage(drawable, ...srcRect, -w / 2, -h / 2, w, h);
    return;
  }
  if (supportsCanvasFilter()) {
    ctx.filter = cssFilter(layer.filters, scale);
    ctx.drawImage(drawable, ...srcRect, -w / 2, -h / 2, w, h);
    ctx.filter = 'none';
    return;
  }
  // No canvas filters: draw the layer apart and change its pixels. Blur is
  // left out there.
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const own = canvas.getContext('2d');
  if (!own) return;
  own.drawImage(drawable, ...srcRect, 0, 0, canvas.width, canvas.height);
  const pixels = own.getImageData(0, 0, canvas.width, canvas.height);
  applyMatrix(pixels.data, filterMatrix(layer.filters ?? {}));
  own.putImageData(pixels, 0, 0);
  ctx.drawImage(canvas, -w / 2, -h / 2, w, h);
}

function drawTextLayer(ctx: Ctx, layer: TextLayer) {
  const { width: w, height: h } = layer;
  const { color, fontSize } = textDefaults(layer);
  const layout = layoutText(layer);
  ctx.translate(-w / 2, -h / 2);
  if (layer.highlight) {
    ctx.fillStyle = layer.highlight;
    ctx.fillRect(0, 0, w, Math.max(h, layout.height));
  }
  ctx.font = fontOf(layer);
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const decoration = decorationOffsets(fontSize);
  for (const line of layout.lines) {
    ctx.fillText(line.text, line.x, line.baseline);
    if (layer.underline && line.width)
      ctx.fillRect(
        line.x,
        line.baseline + decoration.underline,
        line.width,
        decoration.thickness,
      );
    if (layer.strikethrough && line.width)
      ctx.fillRect(
        line.x,
        line.baseline + decoration.strikethrough,
        line.width,
        decoration.thickness,
      );
  }
}

function drawShapeLayer(ctx: Ctx, layer: ShapeLayer) {
  const { width: w, height: h } = layer;
  const path = new Path2D(shapePath(layer.shape, w, h, layer.radius));
  const paint = shapePaint(layer);
  ctx.translate(-w / 2, -h / 2);
  if (paint.fill) {
    ctx.fillStyle = paint.fill;
    ctx.fill(path);
  }
  if (paint.stroke && paint.strokeWidth > 0) {
    ctx.strokeStyle = paint.stroke;
    ctx.lineWidth = paint.strokeWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = layer.shape === 'line' ? 'butt' : 'round';
    ctx.stroke(path);
  }
}

async function drawLayer(ctx: Ctx, layer: Layer, options: RenderOptions) {
  if (layer.visible === false) return;
  ctx.save();
  ctx.globalAlpha = layer.opacity ?? 1;
  ctx.translate(layer.x + layer.width / 2, layer.y + layer.height / 2);
  if (layer.rotation) ctx.rotate((layer.rotation * Math.PI) / 180);
  try {
    if (layer.type === 'image') await drawImageLayer(ctx, layer, options);
    else if (layer.type === 'text') drawTextLayer(ctx, layer);
    else drawShapeLayer(ctx, layer);
  } finally {
    ctx.restore();
  }
}

/** Draws the design on a new canvas. */
export async function renderDesign(
  design: Design,
  options: RenderOptions = {},
): Promise<HTMLCanvasElement> {
  const scale = options.scale ?? 1;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(design.width * scale));
  canvas.height = Math.max(1, Math.round(design.height * scale));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('This browser cannot draw on a canvas.');
  ctx.imageSmoothingQuality = 'high';
  ctx.scale(scale, scale);
  const background = design.background ?? options.matte ?? null;
  if (background) {
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, design.width, design.height);
  }
  // Load every image and alpha mask first, so a slow one does not hold the others.
  const urls: string[] = [];
  for (const layer of design.layers) {
    if (layer.type !== 'image' || layer.visible === false) continue;
    if (!options.frameOverrides?.has(layer.id)) {
      urls.push(options.resolveUrl ? options.resolveUrl(layer.src) : layer.src);
    }
    if (layer.alphaMask) {
      urls.push(
        options.resolveUrl
          ? options.resolveUrl(layer.alphaMask)
          : layer.alphaMask,
      );
    }
  }
  await Promise.all(urls.map(loadImage));
  for (const layer of design.layers) await drawLayer(ctx, layer, options);
  return canvas;
}

const SAVABLE = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

const isOpaqueColor = (color: string | null | undefined): boolean =>
  Boolean(color) &&
  !(color!.length === 9 && color!.slice(7).toLowerCase() !== 'ff');

/**
 * Whether the design can have transparent pixels that JPEG would flatten onto
 * a solid matte (e.g. erased/removed background, circle/rounded corners, or an
 * uncovered transparent canvas).
 */
export function designHasTransparency(design: Design): boolean {
  if (isOpaqueColor(design.background)) return false;
  for (const layer of design.layers) {
    if (layer.visible === false) continue;
    if ((layer.opacity ?? 1) < 1) continue;
    if (layer.rotation) continue;
    const coversCanvas =
      layer.x <= 0 &&
      layer.y <= 0 &&
      layer.x + layer.width >= design.width &&
      layer.y + layer.height >= design.height;
    if (!coversCanvas) continue;
    if (layer.type === 'image') {
      const hasAlphaEdit =
        Boolean(layer.alphaMask) ||
        Boolean(layer.originalSrc) ||
        layer.mask === 'circle' ||
        (layer.mask === 'rounded' && (layer.radius ?? 0) > 0);
      if (!hasAlphaEdit) return false;
    } else if (
      layer.type === 'shape' &&
      layer.shape === 'rectangle' &&
      isOpaqueColor(layer.fill) &&
      !(layer.radius ?? 0)
    ) {
      return false;
    }
  }
  return true;
}

/** The format to save in: the chosen one, or the source's when it can. */
export function outputType(
  format: ExportFormat,
  sourceType?: string,
  design?: Design,
): string {
  if (format !== 'auto') return format;
  const resolved =
    sourceType && SAVABLE.includes(sourceType) ? sourceType : 'image/png';
  if (resolved === 'image/jpeg' && design && designHasTransparency(design)) {
    return 'image/png';
  }
  return resolved;
}

async function fetchBuffer(url: string): Promise<ArrayBuffer> {
  if (url.startsWith('data:')) {
    const match = /^data:[^;,]+;base64,(.*)$/.exec(url);
    if (!match) throw new Error('Unsupported data URL.');
    const binary = atob(match[1]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  }
  const response = await fetch(url, { credentials: 'same-origin' });
  if (!response.ok)
    throw new Error(`Could not fetch ${url} (${response.status})`);
  return response.arrayBuffer();
}

function frameToCanvas(frame: GifFrame): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = frame.width;
  canvas.height = frame.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const imageData = ctx.createImageData(frame.width, frame.height);
    imageData.data.set(frame.data);
    ctx.putImageData(imageData, 0, 0);
  }
  return canvas;
}

function frameAtTime(gif: DecodedGif, timeMs: number): GifFrame {
  const total = gif.frames.reduce((sum, f) => sum + (f.delay || 100), 0) || 100;
  let t = timeMs % total;
  for (const frame of gif.frames) {
    const d = frame.delay || 100;
    if (t < d) return frame;
    t -= d;
  }
  return gif.frames[gif.frames.length - 1];
}

async function decodeAnimatedLayers(
  design: Design,
  resolveUrl?: (src: string) => string,
): Promise<Map<string, DecodedGif>> {
  const result = new Map<string, DecodedGif>();
  for (const layer of design.layers) {
    if (layer.type !== 'image' || layer.visible === false) continue;
    const url = resolveUrl ? resolveUrl(layer.src) : layer.src;
    if (!isGifSource(layer.src) && !isGifSource(url)) continue;
    try {
      const buffer = await fetchBuffer(url);
      if (!isGifBytes(new Uint8Array(buffer))) continue;
      const { decodeGif } = await gifCodec();
      const decoded = decodeGif(buffer);
      if (decoded.frames.length > 1) result.set(layer.id, decoded);
    } catch {
      // Non-GIF or unreadable buffer: treat as static image.
    }
  }
  return result;
}

async function exportAnimatedGif(
  design: Design,
  options: RenderOptions,
  animated: Map<string, DecodedGif>,
): Promise<{ dataUrl: string; contentType: string }> {
  // Choose the GIF layer with the most frames as the master timeline.
  let master: DecodedGif | null = null;
  for (const gif of animated.values()) {
    if (!master || gif.frames.length > master.frames.length) master = gif;
  }

  const outFrames: GifFrame[] = [];
  if (!master) {
    const canvas = await renderDesign(design, { ...options, matte: null });
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('This browser cannot draw on a canvas.');
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    outFrames.push({
      width: canvas.width,
      height: canvas.height,
      data: pixels.data,
      delay: 100,
    });
  } else {
    let elapsed = 0;
    for (let i = 0; i < master.frames.length; i++) {
      const frameOverrides = new Map<string, HTMLCanvasElement>();
      for (const [id, gif] of animated.entries()) {
        const frame =
          gif === master ? gif.frames[i] : frameAtTime(gif, elapsed);
        frameOverrides.set(id, frameToCanvas(frame));
      }
      const canvas = await renderDesign(design, {
        ...options,
        matte: null,
        frameOverrides,
      });
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('This browser cannot draw on a canvas.');
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const delay = master.frames[i].delay || 100;
      outFrames.push({
        width: canvas.width,
        height: canvas.height,
        data: pixels.data,
        delay,
      });
      elapsed += delay;
    }
  }

  const { encodeGif, gifBytesToDataUrl } = await gifCodec();
  const bytes = encodeGif(outFrames, 0);
  return { dataUrl: gifBytesToDataUrl(bytes), contentType: 'image/gif' };
}

export async function exportDesign(
  design: Design,
  options: RenderOptions & {
    format?: ExportFormat;
    quality?: number;
    sourceType?: string;
  } = {},
): Promise<{ dataUrl: string; contentType: string }> {
  let contentType = outputType(
    options.format ?? 'auto',
    options.sourceType,
    design,
  );
  const animated =
    contentType === 'image/gif' || (options.format ?? 'auto') === 'auto'
      ? await decodeAnimatedLayers(design, options.resolveUrl)
      : new Map<string, DecodedGif>();

  if (animated.size > 0 && (options.format ?? 'auto') === 'auto') {
    contentType = 'image/gif';
  }

  if (contentType === 'image/gif') {
    return exportAnimatedGif(design, options, animated);
  }

  const canvas = await renderDesign(design, {
    ...options,
    matte: contentType === 'image/jpeg' ? '#ffffff' : null,
  });
  const dataUrl = canvas.toDataURL(contentType, (options.quality ?? 92) / 100);
  // A browser that cannot write the format falls back to PNG.
  return {
    dataUrl,
    contentType: /^data:([^;,]+)/.exec(dataUrl)?.[1] ?? contentType,
  };
}
