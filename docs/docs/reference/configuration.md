---
myst:
  html_meta:
    "description": "Configuration reference for frontend settings and backend registry records"
    "property=og:description": "Configuration reference for frontend settings and backend registry records"
    "property=og:title": "Configuration reference"
    "keywords": "configuration, settings, registry, controlpanel"
---

# Configuration reference

## Frontend settings (`config.settings.imageEditor`)

| Setting | Type | Default | Description |
| --- | --- | --- | --- |
| `tools` | `Partial<Tools>` | all `true` | Enable or disable `images`, `text`, `shapes`, `crop`, `filters`, `backgroundRemoval`. |
| `canvasPresets` | `CanvasPreset[]` | 6 presets | Canvas size presets (`{ label, width, height }`). |
| `fonts` | `string[]` | 5 system fonts | CSS `font-family` choices for text layers. |
| `colors` | `string[]` | 14 Plone/Volto colors | Palette swatches shown first in color pickers. |
| `exportFormat` | `'auto' \| 'image/png' \| 'image/jpeg' \| 'image/webp' \| 'image/gif'` | `'auto'` | Output format; `auto` keeps PNG/JPEG/WebP/GIF of the source. |
| `exportQuality` | `number` (1–100) | `92` | Output quality for JPEG and WebP. |
| `maxCanvasSize` | `number` | `4096` | Maximum width/height in pixels for canvases and imported images. |
| `maxAssetSize` | `number` | `15728640` | Maximum asset size in bytes sent to the backend. |
| `zoomSteps` | `number[]` | `0.1` to `4` | Zoom levels stepped by toolbar buttons and Ctrl+wheel. |
| `nudge`, `bigNudge` | `number` | `1`, `10` | Keyboard arrow nudge distance, in pixels, without and with `Shift`. |
| `snapTolerance` | `number` | `6` | Screen-pixel snap threshold for alignment guides. |

## Backend registry records (`collective.imageeditor.*`)

Managed via **Site Setup → Image editor** (`@controlpanels/image-editor`):

| Record | Type | Default | Description |
| --- | --- | --- | --- |
| `background_removal` | `Bool` | `True` | Enable `@remove-background` (active when `rembg` is installed). |
| `max_canvas_size` | `Int` (256–16384) | `4096` | Longest canvas or imported image side, in pixels. |
| `export_format` | `Choice` | `auto` | Default export format (`auto`, `image/png`, `image/jpeg`, `image/webp`). |
| `export_quality` | `Int` (1–100) | `92` | Default JPEG/WebP quality. |
| `canvas_presets` | `List[TextLine]` | 6 presets | Entries formatted as `Label|width|height`. |
| `fonts` | `List[TextLine]` | 5 fonts | Allowed CSS `font-family` strings. |
| `max_asset_size` | `Int` (MB) | `15` | Maximum upload/asset size in megabytes. |
