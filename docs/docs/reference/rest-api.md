---
myst:
  html_meta:
    "description": "REST API reference for collective.imageeditor"
    "property=og:description": "REST API reference for collective.imageeditor"
    "property=og:title": "REST API reference"
    "keywords": "REST API, @image-editor-settings, @remove-background, @@image-design-asset"
---

# REST API reference

`collective.imageeditor` exposes two REST API endpoints and one asset streaming view.

## `GET @image-editor-settings`

Available on any content object to users with `View` permission.

```json
{
  "background_removal": true,
  "max_canvas_size": 4096,
  "export_format": "auto",
  "export_quality": 92,
  "canvas_presets": [
    { "label": "Square", "width": 1080, "height": 1080 }
  ],
  "fonts": ["system-ui, sans-serif", "Georgia, serif"],
  "max_asset_size": 15728640
}
```

- `background_removal` is `true` only when the registry setting is enabled **and** `rembg` is importable on the server.
- `max_asset_size` is returned in bytes.

## `POST @remove-background`

Available on any content object to users with `collective.imageeditor: Use background removal` (granted to Manager, Site Administrator, Editor, and Contributor by default).

### Request

```json
{
  "image": "data:image/png;base64,iVBORw0KGgo..."
}
```

Accepts PNG, JPEG, WebP, or GIF base64 data URLs up to `max_asset_size`.

### Response (`200 OK`)

```json
{
  "image": "data:image/png;base64,iVBORw0KGgo...",
  "content_type": "image/png"
}
```

### Error responses

| Status | Error type | Cause |
| --- | --- | --- |
| `400` | `BadRequest` | Missing `image`, unsupported MIME type, malformed base64, or processing error. |
| `401` | `Unauthorized` | User lacks `collective.imageeditor: Use background removal`. |
| `413` | `PayloadTooLarge` | Image exceeds `max_asset_size`. |
| `503` | `ServiceUnavailable` | Background removal is disabled or `rembg` is not installed. |

## `GET <item>/@@image-design-asset/<sha256>`

Streams a deduplicated design asset blob (`src`, `originalSrc`, or `alphaMask`) to users who can view the item. Responds with:

- Original `Content-Type` (`image/png`, `image/jpeg`, `image/webp`, or `image/gif`)
- `X-Content-Type-Options: nosniff`
- `Cache-Control: public, max-age=31536000, immutable` (or `private` for restricted content)
- `404` when the hash is unknown
