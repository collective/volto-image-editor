import type { TextLayer } from '../model/types';

/**
 * Text layout shared by the stage (SVG) and the export (canvas), so both
 * break lines at the same places and put them at the same height.
 */

export type Measure = (text: string, font: string) => number;

let context:
  | CanvasRenderingContext2D
  | OffscreenCanvasRenderingContext2D
  | null
  | undefined;

function measureContext() {
  if (context !== undefined) return context;
  context = null;
  try {
    if (typeof OffscreenCanvas !== 'undefined')
      context = new OffscreenCanvas(1, 1).getContext('2d');
    else if (typeof document !== 'undefined')
      context = document.createElement('canvas').getContext('2d');
  } catch {
    context = null;
  }
  return context;
}

/** Measures with a canvas, or estimates where there is none (tests, SSR). */
export const defaultMeasure: Measure = (text, font) => {
  const ctx = measureContext();
  if (ctx) {
    ctx.font = font;
    return ctx.measureText(text).width;
  }
  const size = Number(/(\d+(?:\.\d+)?)px/.exec(font)?.[1] ?? 16);
  return text.length * size * 0.55;
};

export const DEFAULT_FONT = 'system-ui, sans-serif';

export const textDefaults = (layer: TextLayer) => ({
  fontFamily: layer.fontFamily || DEFAULT_FONT,
  fontSize: layer.fontSize ?? 32,
  lineHeight: layer.lineHeight ?? 1.2,
  color: layer.color ?? '#000000',
  align: layer.align ?? 'left',
});

/** The CSS/canvas `font` shorthand of a text layer. */
export function fontOf(layer: TextLayer): string {
  const { fontFamily, fontSize } = textDefaults(layer);
  return `${layer.italic ? 'italic ' : ''}${layer.bold ? '700' : '400'} ${fontSize}px ${fontFamily}`;
}

export interface TextLine {
  text: string;
  /** Left edge of the line, within the layer. */
  x: number;
  /** Baseline of the line, within the layer. */
  baseline: number;
  width: number;
}

export interface TextLayout {
  lines: TextLine[];
  lineHeight: number;
  /** The height the text needs. */
  height: number;
}

/** Breaks a word too long for the line into pieces that fit. */
function breakWord(word: string, width: number, fits: (t: string) => boolean) {
  const pieces: string[] = [];
  let piece = '';
  for (const char of word) {
    if (piece && !fits(piece + char)) {
      pieces.push(piece);
      piece = char;
    } else piece += char;
  }
  if (piece || !pieces.length) pieces.push(piece);
  return width > 0 ? pieces : [word];
}

export function layoutText(
  layer: TextLayer,
  measure: Measure = defaultMeasure,
): TextLayout {
  const { fontSize, lineHeight, align } = textDefaults(layer);
  const font = fontOf(layer);
  const width = layer.width;
  const fits = (text: string) => measure(text, font) <= width + 0.5;
  const texts: string[] = [];
  for (const paragraph of layer.text.split('\n')) {
    const words = paragraph.split(/(\s+)/).filter((part) => part !== '');
    let line = '';
    for (const word of words) {
      const candidate = line + word;
      if (!line || fits(candidate.trimEnd())) {
        if (!line && !fits(word.trimEnd())) {
          const pieces = breakWord(word, width, fits);
          texts.push(...pieces.slice(0, -1));
          line = pieces[pieces.length - 1];
        } else line = candidate;
      } else {
        texts.push(line.trimEnd());
        line = /^\s+$/.test(word) ? '' : word;
        if (line && !fits(line)) {
          const pieces = breakWord(line, width, fits);
          texts.push(...pieces.slice(0, -1));
          line = pieces[pieces.length - 1];
        }
      }
    }
    texts.push(line.trimEnd());
  }
  const lineBox = fontSize * lineHeight;
  // The same baseline on canvas and in SVG: a line box with the text's em
  // box centered in it, and the baseline at 80% of the em box.
  const baselineOffset = (lineBox - fontSize) / 2 + fontSize * 0.8;
  const lines = texts.map((text, index) => {
    const lineWidth = measure(text, font);
    const x =
      align === 'center'
        ? (width - lineWidth) / 2
        : align === 'right'
          ? width - lineWidth
          : 0;
    return {
      text,
      x,
      baseline: index * lineBox + baselineOffset,
      width: lineWidth,
    };
  });
  return {
    lines,
    lineHeight: lineBox,
    height: Math.max(1, lines.length) * lineBox,
  };
}

/** Where the underline and the strike line go, below and through the text. */
export const decorationOffsets = (fontSize: number) => ({
  underline: fontSize * 0.12,
  strikethrough: -fontSize * 0.28,
  thickness: Math.max(1, fontSize / 16),
});
