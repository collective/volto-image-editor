---
myst:
  html_meta:
    "description": "Design JSON schema reference for image_design"
    "property=og:description": "Design JSON schema reference for image_design"
    "property=og:title": "Design JSON schema"
    "keywords": "JSON schema, image_design, alphaMask, layers"
---

# Design JSON schema

The `image_design` field and `@plone-collective/image-editor-core` share a single JSON Schema (Draft 2020-12) located at:

- `backend/src/collective/imageeditor/design/schema.json`
- `packages/image-editor-core/schema.json` (exported as `@plone-collective/image-editor-core/schema.json`)

## Top-level document

| Property | Type | Required | Description |
| --- | --- | --- | --- |
| `version` | `1` | Yes | Schema version constant. |
| `width` | `integer` (1–16384) | Yes | Canvas width in pixels. |
| `height` | `integer` (1–16384) | Yes | Canvas height in pixels. |
| `background` | `#rrggbb` \| `#rrggbbaa` \| `null` | No | Canvas background color, or `null` for transparent. |
| `layers` | `Layer[]` (max 200) | Yes | Layers in drawing order (bottom first). |

## Common layer properties

Every layer requires `id`, `type`, `x`, `y`, `width`, `height`, and optionally accepts `name`, `rotation` (-360..360), `opacity` (0..1), `visible`, and `locked`.

## Image layer (`type: "image"`)

| Property | Type | Description |
| --- | --- | --- |
| `src` | `string` (required) | Data URL, `asset:<sha256>`, or URL (PNG, JPEG, WebP, GIF). |
| `originalSrc` | `string` | Optional original source before background replacement. |
| `alphaMask` | `string` | Optional PNG or WebP mask whose alpha channel controls visible pixels. |
| `crop` | `{ x, y, width, height }` | Visible fraction (`0`–`1`) of the source image. |
| `flipX`, `flipY` | `boolean` | Horizontal / vertical mirroring. |
| `mask` | `'none' \| 'rounded' \| 'circle'` | Geometric clipping shape. |
| `radius` | `number` | Corner radius in pixels when `mask` is `'rounded'`. |
| `filters` | `{ brightness, contrast, saturation, hue, blur }` | Non-destructive color adjustments. |

## Text layer (`type: "text"`)

Requires `text`; optionally accepts `fontFamily`, `fontSize`, `bold`, `italic`, `underline`, `strikethrough`, `color`, `highlight`, `align` (`left` \| `center` \| `right`), and `lineHeight`.

## Shape layer (`type: "shape"`)

Requires `shape` (`rectangle` \| `ellipse` \| `triangle` \| `arrow` \| `line` \| `star`); optionally accepts `fill`, `stroke`, `strokeWidth`, and `radius`.
