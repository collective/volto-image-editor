import type { ConfigType } from '@plone/registry';
import installRoutes from './config/routes';
import installSettings from './config/settings';
import installWidgets from './config/widgets';

/**
 * The image editor for Plone Aurora: an "Edit image" button on image fields,
 * the field that keeps the layers of an image (`image_design`), and the
 * resource routes the editor calls. List it after `@plone/cmsui` in the
 * app's add-ons, so its image widget wins.
 */
export default function install(config: ConfigType) {
  installSettings(config);
  installWidgets(config);
  installRoutes(config);

  return config;
}
