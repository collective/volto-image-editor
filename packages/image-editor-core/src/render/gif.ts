/**
 * Zero-dependency GIF87a/GIF89a decoder and GIF89a encoder.
 *
 * Keeps `@plone-collective/image-editor-core` dependency-free while preserving
 * animated GIF frames, delays, disposal methods, interlacing, and transparency.
 */

import { isGifBytes } from './gifDetect';

export interface GifFrame {
  width: number;
  height: number;
  /** Full logical-screen RGBA buffer for this frame. */
  data: Uint8ClampedArray;
  /** Frame delay in milliseconds. */
  delay: number;
}

export interface DecodedGif {
  width: number;
  height: number;
  frames: GifFrame[];
}

export { isGifBytes, isGifSource } from './gifDetect';

function lzwDecode(
  minCodeSize: number,
  data: Uint8Array,
  pixelCount: number,
): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const output = new Uint8Array(pixelCount);

  const prefix = new Int32Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4097);

  let codeSize = minCodeSize + 1;
  let codeMask = (1 << codeSize) - 1;
  let nextCode = eoiCode + 1;
  let prevCode = -1;
  let firstChar = 0;

  let bitPos = 0;
  let outPos = 0;
  const totalBits = data.length * 8;

  const readCode = () => {
    let code = 0;
    let bitsRead = 0;
    while (bitsRead < codeSize) {
      if (bitPos >= totalBits) return eoiCode;
      const byteIndex = bitPos >> 3;
      const bitOffset = bitPos & 7;
      const available = Math.min(8 - bitOffset, codeSize - bitsRead);
      const chunk = (data[byteIndex] >> bitOffset) & ((1 << available) - 1);
      code |= chunk << bitsRead;
      bitPos += available;
      bitsRead += available;
    }
    return code & codeMask;
  };

  while (outPos < pixelCount) {
    const code = readCode();
    if (code === eoiCode) break;
    if (code === clearCode) {
      codeSize = minCodeSize + 1;
      codeMask = (1 << codeSize) - 1;
      nextCode = eoiCode + 1;
      prevCode = -1;
      continue;
    }

    let inCode = code;
    let stackTop = 0;
    if (prevCode === -1) {
      if (code < clearCode) {
        output[outPos++] = code;
        prevCode = code;
        firstChar = code;
      }
      continue;
    }

    if (code >= nextCode) {
      stack[stackTop++] = firstChar;
      inCode = prevCode;
    }

    while (inCode >= clearCode && stackTop < 4096) {
      stack[stackTop++] = suffix[inCode];
      inCode = prefix[inCode];
    }
    firstChar = inCode & 0xff;
    stack[stackTop++] = firstChar;

    while (stackTop > 0 && outPos < pixelCount) {
      output[outPos++] = stack[--stackTop];
    }

    if (nextCode < 4096) {
      prefix[nextCode] = prevCode;
      suffix[nextCode] = firstChar;
      nextCode++;
      if (nextCode > codeMask && codeSize < 12) {
        codeSize++;
        codeMask = (1 << codeSize) - 1;
      }
    }
    prevCode = code;
  }

  return output;
}

/**
 * Decodes a GIF87a/GIF89a binary buffer into fully composited RGBA frames.
 */
export function decodeGif(buffer: ArrayBuffer): DecodedGif {
  const bytes = new Uint8Array(buffer);
  if (!isGifBytes(bytes)) throw new Error('Not a valid GIF image.');

  let pos = 6;
  const readU16 = () => {
    const v = bytes[pos] | (bytes[pos + 1] << 8);
    pos += 2;
    return v;
  };
  const readSubBlocks = (): Uint8Array => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (pos < bytes.length) {
      const len = bytes[pos++];
      if (len === 0) break;
      const chunk = bytes.subarray(pos, pos + len);
      chunks.push(chunk);
      total += chunk.length;
      pos += len;
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    return merged;
  };
  const skipSubBlocks = () => {
    while (pos < bytes.length) {
      const len = bytes[pos++];
      if (len === 0) break;
      pos += len;
    }
  };

  const width = readU16();
  const height = readU16();
  const packed = bytes[pos++];
  pos += 2; // background color index + pixel aspect ratio

  let globalColorTable: Uint8Array | null = null;
  if (packed & 0x80) {
    const size = 3 * (1 << ((packed & 0x07) + 1));
    globalColorTable = bytes.subarray(pos, pos + size);
    pos += size;
  }

  const canvas = new Uint8ClampedArray(width * height * 4);
  const frames: GifFrame[] = [];

  let disposal = 0;
  let delay = 100;
  let transparentIndex = -1;

  while (pos < bytes.length) {
    const introducer = bytes[pos++];
    if (introducer === 0x3b) break; // Trailer
    if (introducer === 0x21) {
      // Extension block
      const label = bytes[pos++];
      if (label === 0xf9) {
        const blockSize = bytes[pos++];
        const gcePacked = bytes[pos++];
        const rawDelay = readU16();
        const trans = bytes[pos++];
        if (blockSize > 4) pos += blockSize - 4;
        pos++; // block terminator
        disposal = (gcePacked >> 2) & 0x07;
        delay = rawDelay > 0 ? rawDelay * 10 : 100;
        transparentIndex = gcePacked & 0x01 ? trans : -1;
      } else {
        skipSubBlocks();
      }
      continue;
    }
    if (introducer !== 0x2c) break; // Unknown block

    const left = readU16();
    const top = readU16();
    const fw = readU16();
    const fh = readU16();
    const imgPacked = bytes[pos++];
    const interlaced = !!(imgPacked & 0x40);

    let colorTable = globalColorTable;
    if (imgPacked & 0x80) {
      const size = 3 * (1 << ((imgPacked & 0x07) + 1));
      colorTable = bytes.subarray(pos, pos + size);
      pos += size;
    }

    const minCodeSize = bytes[pos++];
    const compressed = readSubBlocks();
    const indices = lzwDecode(minCodeSize, compressed, fw * fh);

    const saved = disposal === 3 ? new Uint8ClampedArray(canvas) : null;

    const activeColorTable = colorTable;
    const activeTransparent = transparentIndex;
    const drawRow = (srcRow: number, dstY: number) => {
      if (dstY < 0 || dstY >= height || !activeColorTable) return;
      const srcBase = srcRow * fw;
      const dstBase = dstY * width;
      for (let x = 0; x < fw; x++) {
        const dx = left + x;
        if (dx < 0 || dx >= width) continue;
        const ci = indices[srcBase + x];
        if (ci === activeTransparent) continue;
        const co = ci * 3;
        const dst = (dstBase + dx) * 4;
        canvas[dst] = activeColorTable[co];
        canvas[dst + 1] = activeColorTable[co + 1];
        canvas[dst + 2] = activeColorTable[co + 2];
        canvas[dst + 3] = 255;
      }
    };

    if (interlaced) {
      const starts = [0, 4, 2, 1];
      const steps = [8, 8, 4, 2];
      let srcRow = 0;
      for (let pass = 0; pass < 4; pass++) {
        for (let y = starts[pass]; y < fh; y += steps[pass]) {
          drawRow(srcRow++, top + y);
        }
      }
    } else {
      for (let y = 0; y < fh; y++) {
        drawRow(y, top + y);
      }
    }

    frames.push({
      width,
      height,
      data: new Uint8ClampedArray(canvas),
      delay,
    });

    if (disposal === 2) {
      for (let y = 0; y < fh; y++) {
        const dy = top + y;
        if (dy < 0 || dy >= height) continue;
        for (let x = 0; x < fw; x++) {
          const dx = left + x;
          if (dx < 0 || dx >= width) continue;
          const dst = (dy * width + dx) * 4;
          canvas[dst] = 0;
          canvas[dst + 1] = 0;
          canvas[dst + 2] = 0;
          canvas[dst + 3] = 0;
        }
      }
    } else if (disposal === 3 && saved) {
      canvas.set(saved);
    }

    disposal = 0;
    delay = 100;
    transparentIndex = -1;
  }

  return { width, height, frames };
}

/**
 * Quantizes an RGBA image to at most 256 colors using RGB555 histogram
 * median-cut. Reserves index 0 for transparency when `hasAlpha` is true.
 */
function quantizeFrame(rgba: Uint8ClampedArray): {
  palette: Uint8Array;
  indices: Uint8Array;
  transparentIndex: number;
} {
  const pixelCount = rgba.length >> 2;
  let hasAlpha = false;
  // 5 bits per channel = 32768 histogram bins.
  const counts = new Uint32Array(32768);
  const sumR = new Uint32Array(32768);
  const sumG = new Uint32Array(32768);
  const sumB = new Uint32Array(32768);

  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i + 3] < 128) {
      hasAlpha = true;
      continue;
    }
    const r = rgba[i];
    const g = rgba[i + 1];
    const b = rgba[i + 2];
    const bin = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    counts[bin]++;
    sumR[bin] += r;
    sumG[bin] += g;
    sumB[bin] += b;
  }

  const bins: number[] = [];
  for (let bin = 0; bin < 32768; bin++) {
    if (counts[bin] > 0) bins.push(bin);
  }

  const maxColors = hasAlpha ? 255 : 256;

  interface Box {
    bins: number[];
    total: number;
    rMin: number;
    rMax: number;
    gMin: number;
    gMax: number;
    bMin: number;
    bMax: number;
  }

  const makeBox = (list: number[]): Box => {
    let rMin = 31;
    let rMax = 0;
    let gMin = 31;
    let gMax = 0;
    let bMin = 31;
    let bMax = 0;
    let total = 0;
    for (const bin of list) {
      const r = (bin >> 10) & 31;
      const g = (bin >> 5) & 31;
      const b = bin & 31;
      if (r < rMin) rMin = r;
      if (r > rMax) rMax = r;
      if (g < gMin) gMin = g;
      if (g > gMax) gMax = g;
      if (b < bMin) bMin = b;
      if (b > bMax) bMax = b;
      total += counts[bin];
    }
    return { bins: list, total, rMin, rMax, gMin, gMax, bMin, bMax };
  };

  const boxes: Box[] = bins.length ? [makeBox(bins)] : [];

  while (boxes.length > 0 && boxes.length < maxColors) {
    // Pick the splittable box with the widest channel span and most pixels.
    let bestIdx = -1;
    let bestScore = -1;
    for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i];
      if (box.bins.length <= 1) continue;
      const span = Math.max(
        box.rMax - box.rMin,
        box.gMax - box.gMin,
        box.bMax - box.bMin,
      );
      const score = span * box.total;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
    if (bestIdx < 0) break;
    const box = boxes[bestIdx];
    const rSpan = box.rMax - box.rMin;
    const gSpan = box.gMax - box.gMin;
    const bSpan = box.bMax - box.bMin;
    const shift =
      rSpan >= gSpan && rSpan >= bSpan ? 10 : gSpan >= bSpan ? 5 : 0;

    box.bins.sort((a, b) => ((a >> shift) & 31) - ((b >> shift) & 31));
    let acc = 0;
    const half = box.total / 2;
    let split = 1;
    for (let i = 0; i < box.bins.length - 1; i++) {
      acc += counts[box.bins[i]];
      split = i + 1;
      if (acc >= half) break;
    }
    const left = box.bins.slice(0, split);
    const right = box.bins.slice(split);
    boxes.splice(bestIdx, 1, makeBox(left), makeBox(right));
  }

  const palette = new Uint8Array(256 * 3);
  const startIndex = hasAlpha ? 1 : 0;
  const binToIndex = new Uint8Array(32768);

  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    let tr = 0;
    let tg = 0;
    let tb = 0;
    for (const bin of box.bins) {
      tr += sumR[bin];
      tg += sumG[bin];
      tb += sumB[bin];
    }
    const palIndex = startIndex + i;
    const po = palIndex * 3;
    palette[po] = Math.round(tr / box.total);
    palette[po + 1] = Math.round(tg / box.total);
    palette[po + 2] = Math.round(tb / box.total);
    for (const bin of box.bins) {
      binToIndex[bin] = palIndex;
    }
  }

  const indices = new Uint8Array(pixelCount);
  for (let p = 0; p < pixelCount; p++) {
    const offset = p * 4;
    if (rgba[offset + 3] < 128) {
      indices[p] = 0;
    } else {
      const bin =
        ((rgba[offset] >> 3) << 10) |
        ((rgba[offset + 1] >> 3) << 5) |
        (rgba[offset + 2] >> 3);
      indices[p] = binToIndex[bin];
    }
  }

  return { palette, indices, transparentIndex: hasAlpha ? 0 : -1 };
}

/** LZW encoder emitting GIF sub-blocks for 8-bit palette indices. */
function lzwEncode(indices: Uint8Array, minCodeSize = 8): number[] {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const out: number[] = [minCodeSize];
  const block: number[] = [];

  let bitBuf = 0;
  let bitCount = 0;

  const flushBlock = () => {
    if (!block.length) return;
    out.push(block.length, ...block);
    block.length = 0;
  };

  const writeBits = (code: number, size: number) => {
    bitBuf |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      block.push(bitBuf & 0xff);
      if (block.length === 255) flushBlock();
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  // Fixed-size hash table for (prefix << 8 | k) -> code.
  const TABLE_SIZE = 8192;
  const keys = new Int32Array(TABLE_SIZE).fill(-1);
  const vals = new Int16Array(TABLE_SIZE);

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  const reset = () => {
    keys.fill(-1);
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  writeBits(clearCode, codeSize);

  if (indices.length > 0) {
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = (prefix << 8) | k;
      let slot = ((key * 2654435761) >>> 19) & (TABLE_SIZE - 1);
      let found = -1;
      while (keys[slot] !== -1) {
        if (keys[slot] === key) {
          found = vals[slot];
          break;
        }
        slot = (slot + 1) & (TABLE_SIZE - 1);
      }

      if (found !== -1) {
        prefix = found;
      } else {
        writeBits(prefix, codeSize);
        if (nextCode < 4096) {
          keys[slot] = key;
          vals[slot] = nextCode++;
          if (nextCode > 1 << codeSize && codeSize < 12) {
            codeSize++;
          }
        } else {
          writeBits(clearCode, codeSize);
          reset();
        }
        prefix = k;
      }
    }
    writeBits(prefix, codeSize);
  }

  writeBits(eoiCode, codeSize);
  if (bitCount > 0) {
    block.push(bitBuf & 0xff);
  }
  flushBlock();
  out.push(0); // Block terminator
  return out;
}

/**
 * Encodes one or more RGBA frames into a GIF89a binary byte array.
 */
export function encodeGif(frames: GifFrame[], loop = 0): Uint8Array {
  if (!frames.length) throw new Error('Cannot encode a GIF with no frames.');
  const { width, height } = frames[0];
  const chunks: number[] = [];
  const pushU16 = (v: number) => chunks.push(v & 0xff, (v >> 8) & 0xff);

  // Header: GIF89a
  chunks.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61);
  // Logical Screen Descriptor (no global color table; each frame carries its own)
  pushU16(width);
  pushU16(height);
  chunks.push(0x70, 0x00, 0x00);

  // NETSCAPE2.0 application extension for looping when animated
  if (frames.length > 1) {
    chunks.push(
      0x21,
      0xff,
      0x0b,
      // "NETSCAPE2.0"
      0x4e,
      0x45,
      0x54,
      0x53,
      0x43,
      0x41,
      0x50,
      0x45,
      0x32,
      0x2e,
      0x30,
      0x03,
      0x01,
    );
    pushU16(loop);
    chunks.push(0x00);
  }

  for (const frame of frames) {
    const { palette, indices, transparentIndex } = quantizeFrame(frame.data);
    const hasTransparent = transparentIndex >= 0;
    const centiseconds = Math.max(2, Math.round((frame.delay || 100) / 10));

    // Graphic Control Extension: disposal = 2 when transparent, else 1
    const packed = ((hasTransparent ? 2 : 1) << 2) | (hasTransparent ? 1 : 0);
    chunks.push(0x21, 0xf9, 0x04, packed);
    pushU16(centiseconds);
    chunks.push(hasTransparent ? transparentIndex : 0, 0x00);

    // Image Descriptor with 256-entry local color table (0x87)
    chunks.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(width);
    pushU16(height);
    chunks.push(0x87);

    for (let i = 0; i < palette.length; i++) chunks.push(palette[i]);
    const compressed = lzwEncode(indices, 8);
    for (let i = 0; i < compressed.length; i++) chunks.push(compressed[i]);
  }

  chunks.push(0x3b); // Trailer
  return new Uint8Array(chunks);
}

/** Converts a binary byte array into a base64 `data:image/gif;base64,...` URL. */
export function gifBytesToDataUrl(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return `data:image/gif;base64,${btoa(binary)}`;
}
