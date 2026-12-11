# collective.imageeditor

Plone backend for [plone-image-editor](https://github.com/collective/plone-image-editor), a layered image editor for Volto and Plone Aurora.

The editor saves two things: the flattened image, in the Image field as before, and the **design**, the canvas and its image, text and shape layers, so the editor can open the image again with its layers.
This add-on:

- stores the design of an image, and the pictures its layers use, in the `image_design` field;
- serves those pictures;
- exposes the editor settings in a control panel, and to the editor through `@image-editor-settings`;
- removes the background of an image on the server, with the optional [rembg](https://github.com/danielgatis/rembg) engine.

Supported versions: Plone 6.1 and 6.2, Python 3.11 to 3.14.

## Installation

Add `collective.imageeditor` to the requirements of your project, then install the add-on in the Add-ons control panel or with the `collective.imageeditor:default` profile:

```shell
pip install collective.imageeditor
```

Background removal needs rembg and onnxruntime.
They are large, so they are an optional extra:

```shell
pip install "collective.imageeditor[rembg]"
```

rembg downloads its model the first time it runs, into `~/.u2net` (or `$U2NET_HOME`).
The model is `u2net` (Apache 2.0); set `COLLECTIVE_IMAGEEDITOR_REMBG_MODEL` to use another rembg model, and check its license.

Uninstalling the add-on removes its settings, its control panel and the behavior from the Image type.
Designs already stored stay in the items' annotations.

## Settings

The **Image editor** control panel (`@controlpanels/image-editor`, or `@@image-editor-controlpanel` in the Classic UI) edits these registry records, prefixed `collective.imageeditor`:

| Record | Type | Default | Meaning |
| --- | --- | --- | --- |
| `background_removal` | Bool | `True` | Enable the remove-background tool (available when `rembg` is installed). |
| `max_canvas_size` | Int, 256 to 16384 | `4096` | Longest side, in pixels, of a canvas or an imported image. |
| `export_format` | `auto`, `image/png`, `image/jpeg` or `image/webp` | `auto` | Format of the saved image; `auto` keeps the source's format, or PNG when it cannot. |
| `export_quality` | Int, 1 to 100 | `92` | Quality of JPEG and WebP exports. |
| `canvas_presets` | List of `Label\|width\|height` | Square, Landscape 16:9, Portrait 4:5, Story 9:16, Banner, Open Graph | Sizes offered for a new canvas. |
| `fonts` | List of CSS `font-family` values | System UI, Georgia, Courier New, Arial, Times New Roman | Fonts offered for text layers. |
| `max_asset_size` | Int, in MB | `15` | Largest image accepted in a design or by remove-background. |

## REST API

### `GET @image-editor-settings`

Available on any object to users who can view it.

```json
{
  "background_removal": true,
  "max_canvas_size": 4096,
  "export_format": "auto",
  "export_quality": 92,
  "canvas_presets": [{"label": "Square", "width": 1080, "height": 1080}],
  "fonts": ["system-ui, sans-serif", "Georgia, serif"],
  "max_asset_size": 15728640
}
```

- `background_removal` is `true` only when the setting is enabled and rembg is installed.
- `max_asset_size` is in bytes.
- Preset lines that are not `Label|width|height` with whole sides from 1 to `max_canvas_size` are left out.

### `POST @remove-background`

Available on any object to users with the permission `collective.imageeditor: Use background removal`, which the install profile grants to Manager, Site Administrator, Editor and Contributor.

Request:

```json
{"image": "data:image/png;base64,iVBORw0KGgo..."}
```

The image is a PNG, JPEG, WebP or GIF data URL no larger than `max_asset_size`.

Response:

```json
{"image": "data:image/png;base64,iVBORw0KGgo...", "content_type": "image/png"}
```

Errors use the plone.restapi format, `{"error": {"type": "...", "message": "..."}}`:

| Status | Type | When |
| --- | --- | --- |
| 503 | `ServiceUnavailable` | Background removal is disabled, or rembg is not installed. |
| 413 | `PayloadTooLarge` | The image is larger than `max_asset_size`. |
| 400 | `BadRequest` | The body has no `image`, the image is not a supported data URL, or rembg cannot process it. |
| 401 | `Unauthorized` | The user lacks the permission. |

## The design behavior

The behavior `collective.imageeditor.design` (`collective.imageeditor.behaviors.design.IImageDesign`) adds the field `image_design`, and the install profile enables it on the Image type.
The field is a `plone.schema.JSONField` validated against the design schema, [`design/schema.json`](src/collective/imageeditor/design/schema.json), the contract shared with the frontend.
Its widget name is `image_design`.

The editor sends a picture of an image layer (`src`, `originalSrc` before its background was removed, and `alphaMask`, a PNG or WebP mask whose alpha channel defines visible pixels) as a `data:image/(png|jpeg|webp|gif);base64,...` URL (`alphaMask` accepts PNG or WebP only).
When the field is saved, each picture is decoded, checked against `max_asset_size` and its declared type, and stored once, as a blob named by its SHA-256 in an annotation of the item.
The stored design refers to it as `asset:<sha256>`.
Pictures no longer used are deleted; setting the field to `null` deletes the design and every picture.

The REST API gives each stored picture as a URL:

```
<item URL>/@@image-design-asset/<sha256>
```

for example:

```json
{
  "image_design": {
    "version": 1,
    "width": 1080,
    "height": 1080,
    "background": "#ffffff",
    "layers": [
      {
        "id": "photo",
        "type": "image",
        "x": 0,
        "y": 0,
        "width": 1080,
        "height": 720,
        "src": "http://localhost:8080/Plone/my-image/@@image-design-asset/9f86d0...0f00a08"
      }
    ]
  }
}
```

Saving those URLs back, absolute or site relative, with or without `++api++`, keeps the stored pictures.
Other `http(s)` and site-relative URLs are kept as they are.
These are refused with a 400 response: a design that does not match the schema, SVG and any other image type, `javascript:`, `blob:` and other URLs, a picture larger than `max_asset_size`, and a reference to a picture the item does not have.

`@@image-design-asset/<sha256>` streams the picture to users who can view the item, with its content type, `X-Content-Type-Options: nosniff` and a one-year, immutable `Cache-Control` (`public` when anonymous users can view the item, else `private`).
It answers 404 for an unknown hash.
It also works under `++api++`.

## Development

```shell
make install          # Plone and the add-on, with test dependencies, in .venv
make install-rembg    # Optional: rembg and onnxruntime
make create-site      # A Volto site with the add-on installed
make start            # http://localhost:8080
make test             # Tests
make test-coverage    # Tests, with coverage (100 percent, branch coverage)
make lint             # ruff, pyroma, check-python-versions, zpretty
make format
make typecheck
make i18n             # Update the message catalogs
```

Translations are in `src/collective/imageeditor/locales/`, with English and Brazilian Portuguese.

## License

The project is licensed under the GPLv2.
