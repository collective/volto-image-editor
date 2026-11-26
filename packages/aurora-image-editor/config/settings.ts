import type { ConfigType } from '@plone/registry';
import type { EditorSettings } from '@plone-collective/image-editor-core';

declare module '@plone/types' {
  interface SettingsConfig {
    /**
     * Overrides the image editor's defaults, such as its tools or zoom
     * steps. The control panel of `collective.imageeditor`, when installed,
     * has the last word on what it covers.
     */
    imageEditor?: Partial<EditorSettings>;
  }
}

export default function install(config: ConfigType) {
  config.settings.imageEditor = { ...config.settings.imageEditor };
  return config;
}
