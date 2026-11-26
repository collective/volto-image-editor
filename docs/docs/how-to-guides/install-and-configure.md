---
myst:
  html_meta:
    "description": "Install and configure Volto Image Editor, Aurora Image Editor, and collective.imageeditor"
    "property=og:description": "Install and configure Volto Image Editor, Aurora Image Editor, and collective.imageeditor"
    "property=og:title": "Install and configure"
    "keywords": "Plone, Volto, Aurora, collective.imageeditor, configuration"
---

# Install and configure

## Volto frontend

Add the add-on to your Volto policy package:

```json
{
  "addons": ["@plone-collective/volto-image-editor"],
  "dependencies": {
    "@plone-collective/volto-image-editor": "*"
  }
}
```

The add-on registers its enhanced `FileWidget` for `widget.file`, `type.object`, and the `File` / `Image` factories, and registers `DesignWidget` for the `image_design` field.

## Plone Aurora frontend

Add `@plone-collective/aurora-image-editor` to `apps/aurora/package.json` and list it **after** `@plone/cmsui` in `apps/aurora/registry.config.ts`:

```ts
const addons = [
  '@plone/cmsui',
  '@plone-collective/aurora-image-editor',
];
```

## Plone backend (`collective.imageeditor`)

Install the Python package with or without the optional AI background removal engine:

```shell
# Layer storage + control panel only
pip install collective.imageeditor

# With AI background removal (downloads ~170 MB u2net model on first use)
pip install "collective.imageeditor[rembg]"
```

Activate **Image editor** in **Site Setup → Add-ons**.

### Selecting the rembg model

By default, `collective.imageeditor` uses the Apache 2.0 `u2net` model downloaded to `~/.u2net` (or `$U2NET_HOME`). To use a different model supported by `rembg`, set:

```shell
export COLLECTIVE_IMAGEEDITOR_REMBG_MODEL="u2netp"
```

## Site Setup control panel

Administrators configure site-wide defaults in **Site Setup → Image editor**:

- **Background removal**: Enabled by default (`True`); active whenever `rembg` is installed.
- **Maximum canvas size**: Longest side in pixels for canvases and imported images (256–16384, default `4096`).
- **Export format & quality**: `auto`, `image/png`, `image/jpeg`, or `image/webp`, and JPEG/WebP quality (1–100, default `92`).
- **Canvas presets**: One `Label|width|height` entry per line.
- **Fonts**: CSS `font-family` values offered for text layers.
- **Maximum asset size**: Maximum size in MB accepted for stored layer images and background removal (default `15`).

Control panel settings override defaults set in `config.settings.imageEditor`.
