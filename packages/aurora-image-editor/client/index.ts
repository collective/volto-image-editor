import { apiRequest } from '@plone/client';
import type PloneClient from '@plone/client';
import type { RequestResponse } from '@plone/client';
import type { ServerSettings } from '../helpers/backend';

/** `GET /@image-editor-settings` of `collective.imageeditor`. */
export async function getImageEditorSettings(
  this: PloneClient,
): Promise<RequestResponse<ServerSettings>> {
  return apiRequest('get', '/@image-editor-settings', { config: this.config });
}

/**
 * `POST <path>/@remove-background` of `collective.imageeditor`: the image,
 * a data URL, without its background.
 */
export async function removeImageBackground(
  this: PloneClient,
  { path, image }: { path: string; image: string },
): Promise<RequestResponse<{ image: string; content_type?: string }>> {
  const context = path === '/' ? '' : path.replace(/\/+$/, '');
  return apiRequest('post', `${context}/@remove-background`, {
    config: this.config,
    data: { image },
  });
}

export const clientEndpoints = {
  getImageEditorSettings,
  removeImageBackground,
};

declare module '@plone/client' {
  interface PloneClientExtensions {
    getImageEditorSettings: typeof getImageEditorSettings;
    removeImageBackground: typeof removeImageBackground;
  }
}
