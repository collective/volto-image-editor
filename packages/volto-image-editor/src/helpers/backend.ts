import Api, { formatUrl } from '@plone/volto/helpers/Api/Api';
import { flattenToAppURL } from '@plone/volto/helpers/Url/Url';
import type {
  EditorServices,
  EditorSettings,
  EditorSettingsInput,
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

/** Volto's `Api` client, whose methods are added at run time. */
interface ApiClient {
  get: (
    path: string,
    options?: { params?: Record<string, unknown> },
  ) => Promise<unknown>;
  post: (path: string, options?: { data?: unknown }) => Promise<unknown>;
}

const api = () => new Api() as unknown as ApiClient;

const ASSET_VIEW = '/@@image-design-asset/';

/** Whether a source is an asset the server already keeps for the design. */
export const isDesignAsset = (src: string) => src.includes(ASSET_VIEW);

/**
 * A URL of the site the browser can load from the frontend's origin. The
 * design's assets are served by the backend, through `++api++`; images and
 * downloads go through Volto's own proxy.
 */
export function resolveUrl(src: string): string {
  if (src.startsWith('data:') || src.startsWith('blob:')) return src;
  const flat = flattenToAppURL(src);
  if (/^https?:/i.test(flat)) return flat;
  if (isDesignAsset(flat)) return formatUrl(flat);
  return flat;
}

/** The editor's settings from the site, or `null` without the backend add-on. */
export async function fetchServerSettings(): Promise<ServerSettings | null> {
  try {
    return (await api().get('/@image-editor-settings')) as ServerSettings;
  } catch {
    return null;
  }
}

export function toEditorSettings(
  server: ServerSettings | null,
): EditorSettingsInput {
  if (!server) return {};
  return {
    maxCanvasSize: server.max_canvas_size,
    exportFormat: server.export_format,
    exportQuality: server.export_quality,
    canvasPresets: server.canvas_presets,
    fonts: server.fonts?.length ? server.fonts : undefined,
    maxAssetSize: server.max_asset_size,
  } as EditorSettingsInput;
}

interface SearchItem {
  '@id': string;
  UID?: string;
  title?: string;
}

/** Recent images of the site, or the images matching the words. */
export async function searchImages(
  query: string,
): Promise<ImageSearchResult[]> {
  const params: Record<string, unknown> = {
    portal_type: 'Image',
    sort_on: 'modified',
    sort_order: 'reverse',
    b_size: 40,
    metadata_fields: 'UID',
  };
  if (query) params.SearchableText = `${query.replace(/[()"*]/g, ' ').trim()}*`;
  const response = (await api().get('/@search', { params })) as {
    items: SearchItem[];
  };
  return response.items.map((item) => {
    const path = flattenToAppURL(item['@id']);
    return {
      id: item.UID ?? path,
      title: item.title || path.split('/').pop() || path,
      url: `${path}/@@images/image/huge`,
      thumbnail: `${path}/@@images/image/preview`,
    };
  });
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
      ? async (image: string) => {
          const response = (await api().post(
            `${contextPath}/@remove-background`,
            {
              data: { image },
            },
          )) as { image: string };
          return response.image;
        }
      : undefined,
  };
}
