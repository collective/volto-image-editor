import type { Decorator } from '@storybook/react-vite';
import type { FileValue } from '@plone/cmsui/components/FileWidget/FileWidget';
import { SETTINGS_ROUTE } from '../helpers/backend';
import type { ServerSettings } from '../helpers/backend';

export * from '../../image-editor-core/.storybook/fixtures';

/** A landscape in PNG, small enough to keep in the stories. */
const LANDSCAPE_PNG =
  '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';

/** An image field's value, as the form gives it after an upload. */
export const PHOTO: FileValue = {
  data: LANDSCAPE_PNG,
  encoding: 'base64',
  'content-type': 'image/png',
  filename: 'landscape.png',
  size: Math.floor((LANDSCAPE_PNG.length * 3) / 4),
};

/** What `@image-editor-settings` answers when the site has the backend add-on. */
export const SERVER_SETTINGS: ServerSettings = {
  background_removal: false,
  max_canvas_size: 4000,
  export_format: 'auto',
  export_quality: 92,
  canvas_presets: [
    { label: 'Open Graph', width: 1200, height: 630 },
    { label: 'Square', width: 1080, height: 1080 },
  ],
  fonts: [],
  max_asset_size: 10_000_000,
};

/**
 * Answers the add-on's settings route as the app does, with the story's
 * `siteSettings` parameter: the settings of `collective.imageeditor`, or
 * `null` for a site without it. The other requests go out as they are.
 */
let siteSettings: ServerSettings | null = SERVER_SETTINGS;
const fetch = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input.toString();
  if (url === SETTINGS_ROUTE) {
    return new Response(JSON.stringify(siteSettings), {
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return fetch(input, init);
};

export const withSiteSettings: Decorator = (Story, { parameters }) => {
  siteSettings =
    parameters.siteSettings === undefined
      ? SERVER_SETTINGS
      : parameters.siteSettings;
  return <Story />;
};
