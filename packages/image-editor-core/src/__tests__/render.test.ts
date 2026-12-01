import { describe, expect, it } from 'vitest';
import { designHasTransparency, outputType } from '../render/export';
import {
  applyMatrix,
  cssFilter,
  filterMatrix,
  hasCssFilters,
  hasFilters,
} from '../render/filters';
import { decodeGif, encodeGif, isGifBytes, isGifSource } from '../render/gif';
import { contentTypeOf, dataUrlBytes } from '../render/images';
import {
  applySelectionToMask,
  floodFillMask,
  isOpaqueMask,
  paintBrushStroke,
} from '../render/mask';
import { shapePaint, shapePath } from '../render/shapes';
import { applySmooth } from '../render/smooth';
import { fontOf, layoutText } from '../render/text';
import type { Design, TextLayer } from '../model/types';

// Every character is 10 pixels wide.
const measure = (text: string) => text.length * 10;

const text = (patch: Partial<TextLayer>): TextLayer => ({
  id: 't',
  type: 'text',
  x: 0,
  y: 0,
  width: 100,
  height: 10,
  text: '',
  fontSize: 10,
  lineHeight: 1,
  ...patch,
});

describe('text layout', () => {
  it('wraps words to the width and keeps explicit line breaks', () => {
    const layout = layoutText(text({ text: 'aaaa bbbb cccc\ndd' }), measure);
    expect(layout.lines.map((line) => line.text)).toEqual([
      'aaaa bbbb',
      'cccc',
      'dd',
    ]);
    expect(layout.height).toBe(30);
    expect(layout.lines[1].baseline).toBe(18);
  });

  it('breaks words longer than the line', () => {
    const layout = layoutText(
      text({ text: 'abcdefghijklmn', width: 50 }),
      measure,
    );
    expect(layout.lines.map((line) => line.text)).toEqual([
      'abcde',
      'fghij',
      'klmn',
    ]);
  });

  it('aligns lines', () => {
    const layout = layoutText(text({ text: 'ab', align: 'right' }), measure);
    expect(layout.lines[0].x).toBe(80);
    expect(
      layoutText(text({ text: 'ab', align: 'center' }), measure).lines[0].x,
    ).toBe(40);
  });

  it('writes the font shorthand', () => {
    expect(
      fontOf(text({ bold: true, italic: true, fontFamily: 'serif' })),
    ).toBe('italic 700 10px serif');
  });
});

describe('shapes', () => {
  it('draws paths in the layer box', () => {
    expect(shapePath('triangle', 10, 20)).toBe('M5 0L10 20L0 20Z');
    expect(shapePath('rectangle', 10, 20)).toBe('M0 0H10V20H0Z');
    expect(shapePath('rectangle', 10, 20, 50)).toContain('A5 5');
    expect(shapePath('line', 10, 4)).toBe('M0 2H10');
  });

  it('draws lines with their stroke', () => {
    const paint = shapePaint({
      id: 's',
      type: 'shape',
      shape: 'line',
      x: 0,
      y: 0,
      width: 10,
      height: 4,
      fill: '#ff0000',
    });
    expect(paint).toEqual({ fill: null, stroke: '#ff0000', strokeWidth: 4 });
  });
});

describe('filters', () => {
  it('writes CSS filters, blur at the screen scale', () => {
    expect(cssFilter()).toBe('none');
    expect(cssFilter({ brightness: 50, blur: 2 }, 0.5)).toBe(
      'brightness(1.5) blur(1px)',
    );
    expect(hasFilters({ hue: 0 })).toBe(false);
    expect(hasFilters({ hue: 10 })).toBe(true);
    expect(hasFilters({ smooth: 40 })).toBe(true);
    expect(hasCssFilters({ smooth: 40 })).toBe(false);
    expect(hasCssFilters({ smooth: 40, contrast: 10 })).toBe(true);
  });

  it('smooths noisy pixels while preserving sharp edges and alpha', () => {
    // 8x4 image: left half noisy gray (120/140), right half crisp white (255),
    // bottom-left pixel transparent.
    const w = 8;
    const h = 4;
    const pixels = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        if (x < 4) {
          const v = (x + y) % 2 === 0 ? 115 : 145;
          pixels[i] = v;
          pixels[i + 1] = v;
          pixels[i + 2] = v;
        } else {
          pixels[i] = 255;
          pixels[i + 1] = 255;
          pixels[i + 2] = 255;
        }
        pixels[i + 3] = x === 0 && y === h - 1 ? 0 : 255;
      }
    }

    const noop = new Uint8ClampedArray(pixels);
    applySmooth(noop, w, h, 0);
    expect(Array.from(noop)).toEqual(Array.from(pixels));

    const smoothed = new Uint8ClampedArray(pixels);
    applySmooth(smoothed, w, h, 60);
    // Noise on the left half is reduced (two adjacent pixels move closer together)
    const beforeDiff = Math.abs(
      pixels[(1 * w + 1) * 4] - pixels[(1 * w + 2) * 4],
    );
    const afterDiff = Math.abs(
      smoothed[(1 * w + 1) * 4] - smoothed[(1 * w + 2) * 4],
    );
    expect(afterDiff).toBeLessThan(beforeDiff);
    // Crisp white edge on the right stays bright (> 240)
    expect(smoothed[(1 * w + 4) * 4]).toBeGreaterThan(240);
    // Alpha channel is preserved
    expect(smoothed[((h - 1) * w + 0) * 4 + 3]).toBe(0);
    expect(smoothed[(1 * w + 1) * 4 + 3]).toBe(255);
  });

  it('changes pixels as the CSS filters do', () => {
    const pixel = new Uint8ClampedArray([100, 150, 200, 255]);
    applyMatrix(pixel, filterMatrix({ brightness: 100 }));
    expect(Array.from(pixel)).toEqual([200, 255, 255, 255]);
    const gray = new Uint8ClampedArray([255, 0, 0, 255]);
    applyMatrix(gray, filterMatrix({ saturation: -100 }));
    expect(gray[0]).toBe(gray[1]);
    expect(gray[1]).toBe(gray[2]);
    const same = new Uint8ClampedArray([10, 20, 30, 255]);
    applyMatrix(same, filterMatrix({ hue: 360 }));
    expect(Array.from(same)).toEqual([10, 20, 30, 255]);
  });
});

describe('output', () => {
  const baseDesign = (patch: Partial<Design> = {}): Design => ({
    version: 1,
    width: 400,
    height: 300,
    background: null,
    layers: [
      {
        id: 'image',
        type: 'image',
        x: 0,
        y: 0,
        width: 400,
        height: 300,
        src: 'data:image/jpeg;base64,AAAA',
      },
    ],
    ...patch,
  });

  it('keeps the source format when it can', () => {
    expect(outputType('auto', 'image/jpeg')).toBe('image/jpeg');
    expect(outputType('auto', 'image/jpeg', baseDesign())).toBe('image/jpeg');
    expect(outputType('auto', 'image/gif')).toBe('image/gif');
    expect(outputType('image/webp', 'image/jpeg')).toBe('image/webp');
  });

  it('promotes JPEG to PNG in auto mode when the design has transparency', () => {
    const withAlphaMask = baseDesign({
      layers: [
        {
          id: 'image',
          type: 'image',
          x: 0,
          y: 0,
          width: 400,
          height: 300,
          src: 'data:image/jpeg;base64,AAAA',
          alphaMask: 'data:image/png;base64,BBBB',
        },
      ],
    });
    expect(designHasTransparency(withAlphaMask)).toBe(true);
    expect(outputType('auto', 'image/jpeg', withAlphaMask)).toBe('image/png');
    // Explicit JPEG format is respected
    expect(outputType('image/jpeg', 'image/jpeg', withAlphaMask)).toBe(
      'image/jpeg',
    );
    // An opaque canvas background keeps JPEG
    expect(
      outputType('auto', 'image/jpeg', {
        ...withAlphaMask,
        background: '#ffffff',
      }),
    ).toBe('image/jpeg');

    const withRounded = baseDesign({
      layers: [
        {
          id: 'image',
          type: 'image',
          x: 0,
          y: 0,
          width: 400,
          height: 300,
          src: 'data:image/jpeg;base64,AAAA',
          mask: 'circle',
        },
      ],
    });
    expect(outputType('auto', 'image/jpeg', withRounded)).toBe('image/png');

    const uncovered = baseDesign({
      layers: [
        {
          id: 'image',
          type: 'image',
          x: 20,
          y: 20,
          width: 200,
          height: 200,
          src: 'data:image/jpeg;base64,AAAA',
        },
      ],
    });
    expect(outputType('auto', 'image/jpeg', uncovered)).toBe('image/png');
  });

  it('reads data URLs', () => {
    expect(contentTypeOf('data:image/png;base64,AAAA')).toBe('image/png');
    expect(dataUrlBytes('data:image/png;base64,AAAA')).toBe(3);
  });
});

describe('alpha mask operations', () => {
  it('flood-fills a contiguous color region respecting tolerance', () => {
    // 4x4 image: left half white, right half red
    const rgba = new Uint8ClampedArray(4 * 4 * 4);
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const i = (y * 4 + x) * 4;
        rgba[i] = 255;
        rgba[i + 1] = x < 2 ? 255 : 0;
        rgba[i + 2] = x < 2 ? 255 : 0;
        rgba[i + 3] = 255;
      }
    }
    const selection = floodFillMask(rgba, 4, 4, 0, 0, 15);
    expect(selection).not.toBeNull();
    expect(Array.from(selection ?? [])).toEqual([
      1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0,
    ]);

    const mask = new Uint8ClampedArray(4 * 4 * 4).fill(255);
    expect(isOpaqueMask(mask)).toBe(true);
    expect(applySelectionToMask(mask, selection!, true)).toBe(true);
    expect(isOpaqueMask(mask)).toBe(false);
    expect(mask[3]).toBe(0);
    expect(mask[2 * 4 + 3]).toBe(255);
    expect(applySelectionToMask(mask, selection!, false)).toBe(true);
    expect(isOpaqueMask(mask)).toBe(true);
  });

  it('paints interpolated circular and square brush strokes', () => {
    const mask = new Uint8ClampedArray(8 * 8 * 4).fill(255);
    expect(paintBrushStroke(mask, 8, 8, 1, 4, 6, 4, 1, 'circle', true)).toBe(
      true,
    );
    expect(mask[(4 * 8 + 1) * 4 + 3]).toBe(0);
    expect(mask[(4 * 8 + 4) * 4 + 3]).toBe(0);
    expect(mask[(4 * 8 + 6) * 4 + 3]).toBe(0);
    expect(mask[3]).toBe(255);

    expect(paintBrushStroke(mask, 8, 8, 1, 4, 6, 4, 2, 'square', false)).toBe(
      true,
    );
    expect(isOpaqueMask(mask)).toBe(true);
  });
});

describe('animated GIF codec', () => {
  it('encodes and decodes multi-frame GIFs with delays and transparency', () => {
    const makeFrame = (
      r: number,
      g: number,
      b: number,
      transparentCorner: boolean,
    ) => {
      const data = new Uint8ClampedArray(4 * 4 * 4);
      for (let i = 0; i < 16; i++) {
        data[i * 4] = r;
        data[i * 4 + 1] = g;
        data[i * 4 + 2] = b;
        data[i * 4 + 3] = transparentCorner && i === 0 ? 0 : 255;
      }
      return data;
    };

    const bytes = encodeGif(
      [
        { width: 4, height: 4, data: makeFrame(240, 20, 20, true), delay: 120 },
        {
          width: 4,
          height: 4,
          data: makeFrame(20, 200, 40, false),
          delay: 250,
        },
      ],
      0,
    );
    expect(isGifBytes(bytes)).toBe(true);
    expect(isGifSource('data:image/gif;base64,R0lG')).toBe(true);
    expect(isGifSource('/media/cat.gif')).toBe(true);

    const decoded = decodeGif(bytes.buffer.slice(0) as ArrayBuffer);
    expect(decoded.width).toBe(4);
    expect(decoded.height).toBe(4);
    expect(decoded.frames).toHaveLength(2);
    expect(decoded.frames[0].delay).toBe(120);
    expect(decoded.frames[1].delay).toBe(250);
    // Corner pixel of frame 0 stayed transparent; center pixel is reddish
    expect(decoded.frames[0].data[3]).toBe(0);
    expect(decoded.frames[0].data[5 * 4]).toBeGreaterThan(200);
    // Frame 1 is greenish
    expect(decoded.frames[1].data[5 * 4 + 1]).toBeGreaterThan(180);
  });
});
