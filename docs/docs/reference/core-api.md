---
myst:
  html_meta:
    "description": "API reference for @plone-collective/image-editor-core"
    "property=og:description": "API reference for @plone-collective/image-editor-core"
    "property=og:title": "Core package API"
    "keywords": "image-editor-core, React API, exportDesign, decodeGif, floodFillMask"
---

# Core package API (`@plone-collective/image-editor-core`)

## `<ImageEditor />`

| Prop | Type | Description |
| --- | --- | --- |
| `design` | `Design \| null` | Previously saved design to reopen with its layers. |
| `src` | `string \| null` | Initial image URL or data URL when no saved design exists. |
| `sourceType` | `string` | Original MIME type (used by `exportFormat: 'auto'`). |
| `title` | `string` | Accessible modal dialog title (typically the filename). |
| `locale` | `string` | Built-in catalog locale (`en`, `pt-br`, `es`, `de`, `ca`). |
| `translate` | `Translate` | Optional host translation override. |
| `settings` | `EditorSettingsInput` | Partial settings merged with `DEFAULT_SETTINGS`. |
| `services` | `EditorServices` | Optional host callbacks (`resolveUrl`, `searchImages`, `removeBackground`). |
| `components` | `EditorComponents` | Optional host UI overrides (for example `{ ColorPicker }`). |
| `onSave` | `(result: SaveResult) => void \| Promise<void>` | Called with flattened `dataUrl`, `contentType`, `width`, `height`, and `design`. |
| `onCancel` | `() => void` | Called when the editor closes without saving. |

## Exported helpers

- **Rendering & export**: `renderDesign(design, options)`, `exportDesign(design, options)`, `outputType(format, sourceType)`
- **Design management**: `emptyDesign()`, `designFromImage()`, `mergeSettings()`, `embedSources(design, options)`, `isDesign(value)`
- **Animated GIF codec**: `decodeGif(buffer)`, `encodeGif(frames, loop)`, `gifBytesToDataUrl(bytes)`, `isGifBytes(bytes)`, `isGifSource(src, contentType)`
- **Alpha mask utilities**: `floodFillMask(...)`, `applySelectionToMask(...)`, `paintBrushStroke(...)`, `extractAlphaMask(...)`, `isOpaqueMask(...)`
- **Color utilities**: `normalizeHex(value)`, `hexToHsv(hex)`, `hsvToHex(hsv)`
- **Standalone panels**: `LayersPanel`, `PropertiesPanel`, `Toolbar`, `ColorPicker`
