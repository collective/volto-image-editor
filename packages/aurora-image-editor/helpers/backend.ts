/**
 * The site's side of the editor, as the browser sees it. The browser never
 * calls the Plone REST API: it calls the resource routes of this add-on
 * (`config/routes.ts`), which use the Plone client of the request.
 */
import type {
  EditorServices,
  EditorSettings,
  ImageSearchResult,
} from '@plone-collective/image-editor-core';

/** What `@image-editor-settings` answers (collective.imageeditor). */
export interface ServerSettings {
  background_removal: boolean;
  max_canvas_size: number;
  export_format: EditorSettings['exportFormat'];
  export_quality: number;
  canvas_presets: { label: string; width: number; height: number }[];
  fonts: string[];
  max_asset_size: number;
}

/** The resource routes of this add-on. */
export const SETTINGS_ROUTE = '/@image-editor-settings';
export const REMOVE_BACKGROUND_ROUTE = '/@image-editor-remove-background';
export const ASSET_ROUTE = '/@image-editor-asset';

const ASSET_VIEW = '/@@image-design-asset/';

/**
 * Whether a source is an asset the server already keeps for the design,
 * such as `/news/photo/@@image-design-asset/<sha256>`. The design sends it
 * back as it is, and the server recognizes it.
 */
export const isDesignAsset = (src: string) =>
  src.includes(ASSET_VIEW) && !src.startsWith(`${ASSET_ROUTE}/`);

/**
 * A URL the browser can load from the frontend's origin, signed in.
 *
 * Aurora gives the content with app paths. Its images and downloads
 * (`@@images`, `@@download`) are already served by the frontend; the assets
 * of a design go through the `@image-editor-asset` route.
 */
export function resolveUrl(src: string): string {
  if (/^(data|blob):/i.test(src)) return src;
  if (src.startsWith('/') && isDesignAsset(src)) return `${ASSET_ROUTE}${src}`;
  return src;
}

const getJSON = async <T>(url: string, signal?: AbortSignal) => {
  const response = await fetch(url, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  return (await response.json()) as T;
};

/** The editor's settings from the site, or `null` without the backend add-on. */
export async function fetchServerSettings(): Promise<ServerSettings | null> {
  try {
    const settings = await getJSON<ServerSettings | null>(SETTINGS_ROUTE);
    return settings && typeof settings === 'object' ? settings : null;
  } catch {
    return null;
  }
}

export function toEditorSettings(
  server: ServerSettings | null,
): Partial<EditorSettings> {
  if (!server) return {};
  return {
    maxCanvasSize: server.max_canvas_size,
    exportFormat: server.export_format,
    exportQuality: server.export_quality,
    canvasPresets: server.canvas_presets,
    fonts: server.fonts?.length ? server.fonts : undefined,
    maxAssetSize: server.max_asset_size,
  } as Partial<EditorSettings>;
}

interface SearchItem {
  '@id': string;
  UID?: string;
  title?: string;
}

/**
 * Recent images of the site, or the images matching the words, through
 * the CMS UI's `@search` route (which adds the trailing `*` itself).
 */
export async function searchImages(
  query: string,
  signal?: AbortSignal,
): Promise<ImageSearchResult[]> {
  const params = new URLSearchParams({
    portal_type: 'Image',
    sort_on: 'modified',
    sort_order: 'reverse',
    b_size: '40',
    metadata_fields: 'UID',
  });
  const words = query.replace(/[()"*]/g, ' ').trim();
  if (words) params.set('SearchableText', words);
  const response = await getJSON<{ items?: SearchItem[] }>(
    `/@search?${params}`,
    signal,
  );
  return (response.items ?? []).map((item) => {
    const path = item['@id'].replace(/\/+$/, '');
    return {
      id: item.UID ?? path,
      title: item.title || path.split('/').pop() || path,
      url: `${path}/@@images/image/huge`,
      thumbnail: `${path}/@@images/image/preview`,
    };
  });
}

/** Removes the background of an image, on the server, in a content's context. */
export async function removeBackground(
  contextPath: string,
  image: string,
): Promise<string> {
  const context = contextPath === '/' ? '' : contextPath.replace(/\/+$/, '');
  const response = await fetch(`${REMOVE_BACKGROUND_ROUTE}${context}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ image }),
  });
  const body = (await response.json().catch(() => null)) as {
    image?: string;
    message?: string;
    error?: { message?: string };
  } | null;
  if (!response.ok || typeof body?.image !== 'string') {
    throw new Error(
      body?.error?.message ||
        body?.message ||
        `Background removal failed (${response.status})`,
    );
  }
  return body.image;
}

/** The services of the site; background removal only when it is on. */
export function editorServices(
  server: ServerSettings | null,
  contextPath: string,
): EditorServices {
  return {
    resolveUrl,
    searchImages,
    removeBackground: server?.background_removal
      ? (image: string) => removeBackground(contextPath, image)
      : undefined,
  };
}
