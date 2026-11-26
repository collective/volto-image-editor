import type { ConfigType } from '@plone/registry';
import { ImageFileWidget } from '../components/ImageFileWidget/ImageFileWidget';
import { DesignWidget } from '../components/DesignWidget/DesignWidget';

export default function install(config: ConfigType) {
  // Image fields, such as the image of an Image or a lead image: the CMS
  // UI's file widget, with the image editor.
  config.registerWidget({
    key: 'factory',
    definition: { Image: ImageFileWidget },
  });
  // The layers that `collective.imageeditor` keeps with an image.
  config.registerWidget({
    key: 'id',
    definition: { image_design: DesignWidget },
  });
  config.registerWidget({
    key: 'widget',
    definition: { image_design: DesignWidget },
  });

  return config;
}
