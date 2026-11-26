---
myst:
  html_meta:
    "description": "Architecture of the four packages, design JSON, alphaMask blobs, and GIF pipeline"
    "property=og:description": "Architecture of the four packages, design JSON, alphaMask blobs, and GIF pipeline"
    "property=og:title": "Architecture"
    "keywords": "architecture, image-editor-core, collective.imageeditor, alphaMask, GIF"
---

# Architecture

## Four-package split

This repository separates the editing engine from Plone frontend adapters and backend persistence:

1. **`@plone-collective/image-editor-core`**: Pure React + TypeScript + plain CSS editor with zero runtime dependencies. It renders inside a native `<dialog>`, manages undo/redo history, composites layers on HTML5 Canvas, runs magic-wand/brush pixel masking, and includes a built-in GIF87a/GIF89a codec.
2. **`@plone-collective/volto-image-editor`**: Volto 18+ add-on that replaces `FileWidget`, lazy-loads `ImageEditorDialog` on demand, injects `PloneColorPicker` (`@plone/components`), and talks to `collective.imageeditor`.
3. **`@plone-collective/aurora-image-editor`**: Adapter for Plone Aurora (`@plone/cmsui`, React 19) using resource routes and the exact same core editor.
4. **`collective.imageeditor`**: Plone 6 backend add-on providing the `image_design` behavior, SHA-256 deduplicated blob asset storage, Site Setup control panel, `@image-editor-settings`, and optional `[rembg]` `@remove-background`.

## Non-destructive designs and `alphaMask`

When an editor saves an image, two artifacts are produced:

- The **flattened image** written into the item's standard `image` field (so public pages, image scales, and CDN caches work unchanged).
- The **design JSON** written into `image_design`, validated against `schema.json` on both client and server.

Each `image` layer can reference up to three pictures:

- `src`: the layer's picture.
- `originalSrc`: optional original picture when a full-image replacement occurred.
- `alphaMask`: optional PNG or WebP image whose alpha channel controls which pixels of `src` are visible.

When `collective.imageeditor` saves `image_design`, every `data:` URL in `src`, `originalSrc`, and `alphaMask` is verified against its declared MIME type and `max_asset_size`, deduplicated by SHA-256 into an `OOBTree` of `NamedBlobImage` objects in the item's annotations, and rewritten to `asset:<sha256>`. Unreferenced blobs are garbage-collected automatically.

On read, the REST API serializer expands `asset:<sha256>` into `<item URL>/@@image-design-asset/<sha256>`, streamed with immutable cache headers and `X-Content-Type-Options: nosniff`.

## Animated GIF export pipeline

Static PNG, JPEG, and WebP exports draw the layer stack once onto an HTML5 `<canvas>`. When exporting a GIF (`format === 'image/gif'` or `format === 'auto'` with an animated GIF layer):

1. `decodeGif` parses each visible GIF layer's frames, LZW streams, interlacing, transparency, and disposal methods (`0`–`3`) into composited RGBA frames.
2. The longest animated GIF layer drives the master timeline; any secondary animated GIF layers are sampled by elapsed timestamp.
3. Each frame renders the full layer stack (crops, rotations, filters, `alphaMask`, text, and shapes) onto a canvas.
4. `encodeGif` reduces each frame to a palette of 256 colors (median cut) (reserving index `0` for transparency when present) and writes a looping GIF89a binary with original frame delays.

## Accessibility model

- Native `<dialog>` (`showModal()`) handles focus trapping, inert background, and focus restoration to the opener button.
- Popovers (such as `PloneColorPicker`) portal into the `<dialog>` element so they remain interactive in the browser's top layer.
- Every layer action (select, move, reorder, crop, toggle visibility/lock, undo/redo) has full keyboard support, WCAG 2.2 target sizes (at least 24 by 24 pixels for the stacked reorder arrows), visible labels, and ARIA live-region announcements.
