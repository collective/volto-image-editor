# @plone-collective/image-editor-core

The layered image editor shared by [`@plone-collective/volto-image-editor`](https://www.npmjs.com/package/@plone-collective/volto-image-editor) and `@plone-collective/aurora-image-editor`: images, text and shapes on a canvas, in an accessible modal dialog.

It depends on React only (18 or 19), ships plain CSS and its own translations (English, Brazilian Portuguese, Spanish, German and Catalan), and knows nothing of Volto, Aurora or Plone. A frontend gives it a few services through props.

## Use

```tsx
import { ImageEditor } from '@plone-collective/image-editor-core';
import '@plone-collective/image-editor-core/styles.css';

<ImageEditor
  src="/my-image/@@images/image/huge" // or design={savedDesign}
  sourceType="image/jpeg"
  title="my-image.jpg"
  locale="pt-br"
  settings={{ tools: { shapes: false }, exportFormat: 'image/webp' }}
  services={{
    resolveUrl: (src) => src, // map a stored source to a URL the browser loads
    searchImages: async (query, signal) => [], // images of the site
    removeBackground: async (dataUrl) => dataUrl, // a data URL without background
  }}
  onSave={({ dataUrl, contentType, width, height, design }) => {
    // Store the flattened image, and the design to edit it again.
  }}
  onCancel={() => {}}
/>;
```

Load it lazily (`React.lazy`, `@loadable/component`): it then costs nothing until an editor opens it. Minified and gzipped, it is about 24 kB of JavaScript and 4 kB of CSS.

## The design

`onSave` gives the flattened image and a **design**: the canvas and its layers, as JSON. Its schema is [`schema.json`](schema.json), also exported as `@plone-collective/image-editor-core/schema.json`; the `collective.imageeditor` backend validates designs against the same file. Pass a saved design back as `design` to edit its layers again.

Before storing a design, `embedSources(design, { keep, resolveUrl })` writes the pictures it links to into it as data URLs, except those `keep` accepts (such as pictures the server already stores). The picture being replaced is linked by its URL, so it must be embedded.

Other exports: `exportDesign` and `renderDesign` (draw a design without the editor, including animated GIFs; the GIF codec, `decodeGif` and `encodeGif`, is its own entry, `@plone-collective/image-editor-core/gif`, loaded only when a GIF is involved), `floodFillMask`/`paintBrushStroke` (alpha-mask tools), `ColorPicker`, `LayersPanel`, `PropertiesPanel`, `Toolbar`, `isDesign`, `mergeSettings`, `DEFAULT_SETTINGS`, the translation helpers, and the types. Hosts can replace the built-in color picker via `components={{ ColorPicker }}`.

## Theming

Change the custom properties on `.ie-editor`: `--ie-accent`, `--ie-accent-soft`, `--ie-accent-strong`, `--ie-bg`, `--ie-panel-bg`, `--ie-border`, `--ie-text`, `--ie-muted`, `--ie-radius`, `--ie-font`, `--ie-layers-width`, `--ie-side-width`.

## Development

```shell
pnpm build      # dist/, with tsup
pnpm dev        # rebuild on change
pnpm vitest     # unit and component tests
pnpm typecheck
```

Translations are in `src/i18n/locales/`, one JSON file per language, keyed by the ids in `src/i18n/messages.ts`. A test checks that every language has every message with the same placeholders.

## License

MIT
