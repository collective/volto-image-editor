import type { ConfigType } from '@plone/registry';
import { DesignWidget, FileWidget } from '../components/Widgets';

export const registerWidgets = (config: ConfigType) => {
  // File and image fields: the content's own file, and lead images.
  config.widgets.widget.file = FileWidget;
  config.widgets.factory = {
    ...config.widgets.factory,
    File: FileWidget,
    Image: FileWidget,
  };
  config.widgets.type.object = FileWidget;
  // The layers that collective.imageeditor keeps with an image.
  config.widgets.id.image_design = DesignWidget;

  return config;
};
