import type { ConfigType } from '@plone/registry';
import type { EditorSettingsInput } from '@plone-collective/image-editor-core';

/**
 * `config.settings.imageEditor` overrides the editor's defaults, such as its
 * tools or zoom steps. The site's control panel, when collective.imageeditor
 * is installed, has the last word on what it covers.
 */
export const install = (config: ConfigType) => {
  const settings = config.settings as unknown as {
    imageEditor?: EditorSettingsInput;
  };
  settings.imageEditor = { ...settings.imageEditor };
  return config;
};

export default install;
