/**
 * The server-only configuration of the image editor.
 */
import type { ConfigType } from '@plone/registry';
import { clientEndpoints } from '../client';

export default function install(config: ConfigType) {
  // The endpoints of `collective.imageeditor`, on the Plone client of each
  // request, for the routes in `config/routes.ts`.
  config.registerUtility({
    name: '@plone-collective/aurora-image-editor',
    type: 'clientEndpoints',
    method: () => clientEndpoints,
  });

  return config;
}
