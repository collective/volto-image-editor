import type { ConfigType } from '@plone/registry';

/**
 * The resource routes the editor calls from the browser. They use the Plone
 * client of the request, so the browser never calls the REST API itself.
 * Resources take a single `@`: Aurora doesn't load the content for them.
 */
export default function install(config: ConfigType) {
  config.registerRoute({
    type: 'route',
    path: '@image-editor-settings',
    file: '@plone-collective/aurora-image-editor/routes/settings.ts',
    options: { id: 'image-editor-settings' },
  });
  config.registerRoute({
    type: 'prefix',
    path: '@image-editor-remove-background',
    children: [
      {
        type: 'route',
        path: '*',
        file: '@plone-collective/aurora-image-editor/routes/removeBackground.ts',
      },
    ],
  });
  config.registerRoute({
    type: 'prefix',
    path: '@image-editor-asset',
    children: [
      {
        type: 'route',
        path: '*',
        file: '@plone-collective/aurora-image-editor/routes/asset.ts',
      },
    ],
  });

  return config;
}
