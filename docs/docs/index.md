---
myst:
  html_meta:
    "description": "A layered, accessible image editor for Plone (Volto and Aurora) with background removal, magic wand, and animated GIF support."
    "property=og:description": "A layered, accessible image editor for Plone (Volto and Aurora) with background removal, magic wand, and animated GIF support."
    "property=og:title": "Plone Image Editor"
    "keywords": "Plone, Volto, Aurora, Image Editor, documentation, collective.imageeditor"
---

# Plone Image Editor

**Plone Image Editor** is a layered, accessible image editor for {term}`Plone` frontends ({term}`Volto` and {term}`Aurora`), paired with the optional [`collective.imageeditor`](https://github.com/collective/plone-image-editor/tree/main/backend) backend add-on.

Editors select **Edit image** right next to an image field to compose images, text, and shapes on a canvas, crop and adjust pictures, remove or refine backgrounds with AI, magic wand, and brush tools, edit animated GIFs, and save both the flattened image and its editable layers.

## Key capabilities

- **Layered canvas**: Combine uploaded, pasted, dropped, or site images, styled text, and vector shapes (rectangle, ellipse, triangle, arrow, line, star) with snapping guides, undo/redo, lock/hide, and visible arrow buttons plus drag-and-drop layer ordering.
- **Native Plone ColorPicker**: Uses `@plone/components` color pickers with site palette swatches inside the editor's modal dialog.
- **Background removal & mask refinement**: Automatic server-side background removal via `rembg` (enabled by default when installed), plus client-side **Magic Wand** (erase & restore by color tolerance) and **Brush / Eraser** stored non-destructively in `alphaMask`.
- **Animated GIF support**: Edit animated GIFs (crop, filters, text, shapes, masks) and export multi-frame animated GIFs preserving frame delays and transparency.
- **Small & lazy-loaded**: `@plone-collective/image-editor-core` has zero runtime dependencies besides React and loads only when an editor opens it.
- **Accessible by design**: Native modal `<dialog>`, full keyboard workflows, ARIA live announcements, forced-colors and `prefers-reduced-motion` support.

## Documentation map

- **{doc}`tutorials/index`**: Step-by-step walkthrough to install and make your first layered edit.
- **{doc}`how-to-guides/index`**: Practical guides for installation, editing layers and GIFs, background removal, and theming/customization.
- **{doc}`concepts/index`**: How the four-package architecture, design JSON, `alphaMask` blob storage, and GIF pipeline work.
- **{doc}`reference/index`**: Configuration options, REST API endpoints, design JSON schema, and `@plone-collective/image-editor-core` API.
- **{doc}`contributing/index`**: Set up the repository, check a change, and release the packages.

```{toctree}
:caption: Tutorials
:maxdepth: 2
:hidden: true

tutorials/index
```

```{toctree}
:caption: How-to guides
:maxdepth: 2
:hidden: true

how-to-guides/index
```

```{toctree}
:caption: Concepts
:maxdepth: 2
:hidden: true

concepts/index
```

```{toctree}
:caption: Reference
:maxdepth: 2
:hidden: true

reference/index
```

```{toctree}
:caption: Glossary
:maxdepth: 1
:hidden: true

glossary
```

```{toctree}
:caption: Contributing
:maxdepth: 2
:hidden: true

contributing/index
```
