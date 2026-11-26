import type { ConfigType } from '@plone/registry';
import imageSVG from '@plone/volto/icons/image.svg';
import installSettings from './config/settings';
import { registerWidgets } from './config/widgets';

function applyConfig(config: ConfigType) {
  installSettings(config);
  registerWidgets(config);
  // The control panel of collective.imageeditor.
  config.settings.controlPanelsIcons = {
    ...config.settings.controlPanelsIcons,
    'image-editor': imageSVG,
  };

  return config;
}

export default applyConfig;
