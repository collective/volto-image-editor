/** Cheap GIF checks, apart from the codec, which loads only when needed. */

/** True when `bytes` starts with the GIF87a or GIF89a signature. */
export function isGifBytes(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 6 &&
    bytes[0] === 0x47 && // G
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x38 && // 8
    (bytes[4] === 0x37 || bytes[4] === 0x39) && // 7 or 9
    bytes[5] === 0x61 // a
  );
}

/** Heuristic check for whether a layer source or content type is a GIF. */
export function isGifSource(src: string, contentType?: string): boolean {
  if (contentType?.toLowerCase() === 'image/gif') return true;
  const lower = src.trim().toLowerCase();
  if (lower.startsWith('data:image/gif')) return true;
  const path = lower.split(/[?#]/)[0];
  return path.endsWith('.gif');
}
