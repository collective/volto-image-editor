---
myst:
  html_meta:
    "description": "Customize tools, color palette, theme variables, and color picker components"
    "property=og:description": "Customize tools, color palette, theme variables, and color picker components"
    "property=og:title": "Customize and theme"
    "keywords": "theming, CSS custom properties, color palette, custom ColorPicker"
---

# Customize and theme

## Configure defaults in Volto

Override any editor setting in `config.settings.imageEditor` inside your project's `applyConfig`:

```ts
import type { ConfigType } from '@plone/registry';

export default function applyConfig(config: ConfigType) {
  config.settings.imageEditor = {
    ...config.settings.imageEditor,
    tools: {
      shapes: true,
      backgroundRemoval: true,
    },
    colors: ['#000000', '#ffffff', '#8a1538', '#007eb1', '#2e8540', '#f29f05'],
    canvasPresets: [
      { label: 'Hero banner', width: 1600, height: 600 },
      { label: 'Social card', width: 1200, height: 630 },
    ],
    fonts: ['"Open Sans", sans-serif', 'Georgia, serif'],
    exportFormat: 'image/webp',
    exportQuality: 85,
  };
  return config;
}
```

When `collective.imageeditor` is installed on the backend, settings managed by the Site Setup control panel take precedence over frontend defaults.

## Theme with CSS custom properties

All colors, borders, radii, and panel widths are exposed as CSS custom properties on `.ie-editor`:

```css
.ie-editor {
  --ie-accent: #8a1538;
  --ie-accent-soft: #f6e8ec;
  --ie-accent-strong: #6d102c;
  --ie-bg: #f4f5f7;
  --ie-panel-bg: #ffffff;
  --ie-border: #d0d4da;
  --ie-text: #1f2328;
  --ie-muted: #5c6370;
  --ie-radius: 6px;
  --ie-layers-width: 18rem;
  --ie-side-width: 18rem;
}
```

## Inject a custom ColorPicker

`@plone-collective/volto-image-editor` automatically injects `PloneColorPicker` (backed by `@plone/components`) into `@plone-collective/image-editor-core`. If you embed `ImageEditor` directly in another React host, pass your own component via the `components` prop:

```tsx
import { ImageEditor } from '@plone-collective/image-editor-core';
import type { ColorPickerProps } from '@plone-collective/image-editor-core';

// A swatch per color of the palette. A picker with a popover must render
// it inside `portalContainer`, the editor's modal dialog, to be usable.
function MyColorPicker({ label, value, onChange, palette }: ColorPickerProps) {
  return (
    <div role="group" aria-label={label}>
      {palette.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={color}
          aria-pressed={color === value}
          style={{ background: color, width: 24, height: 24 }}
          onClick={() => onChange(color)}
        />
      ))}
    </div>
  );
}

export function MyEditor(props: { src: string; onClose: () => void }) {
  return (
    <ImageEditor
      src={props.src}
      components={{ ColorPicker: MyColorPicker }}
      onSave={() => props.onClose()}
      onCancel={props.onClose}
    />
  );
}
```
