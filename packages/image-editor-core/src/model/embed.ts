import { urlToDataUrl } from '../render/images';
import type { Design, Layer } from './types';

export interface EmbedOptions {
  /** Sources to leave as they are, such as assets the server already has. */
  keep?: (src: string) => boolean;
  resolveUrl?: (src: string) => string;
}

/**
 * The design with the images it links to written into it as data URLs, so
 * it no longer depends on them: the image being replaced, most of all.
 * Data URLs, `asset:` references and the sources `keep` accepts stay.
 */
export async function embedSources(
  design: Design,
  { keep = () => false, resolveUrl = (src) => src }: EmbedOptions = {},
): Promise<Design> {
  const cache = new Map<string, Promise<string>>();
  const embed = (src: string | undefined) => {
    if (
      !src ||
      src.startsWith('data:') ||
      src.startsWith('asset:') ||
      keep(src)
    )
      return Promise.resolve(src);
    if (!cache.has(src)) cache.set(src, urlToDataUrl(resolveUrl(src)));
    return cache.get(src) as Promise<string>;
  };
  const layers = await Promise.all(
    design.layers.map(async (layer): Promise<Layer> => {
      if (layer.type !== 'image') return layer;
      const [src, originalSrc, alphaMask] = await Promise.all([
        embed(layer.src),
        embed(layer.originalSrc),
        embed(layer.alphaMask),
      ]);
      return {
        ...layer,
        src: src as string,
        ...(originalSrc ? { originalSrc } : {}),
        ...(alphaMask ? { alphaMask } : {}),
      };
    }),
  );
  return { ...design, layers };
}

/** Whether a value looks like a design this editor can open. */
export function isDesign(value: unknown): value is Design {
  const design = value as Design | null;
  return (
    !!design &&
    typeof design === 'object' &&
    design.version === 1 &&
    typeof design.width === 'number' &&
    typeof design.height === 'number' &&
    Array.isArray(design.layers)
  );
}
