---
myst:
  html_meta:
    "description": "Glossary of Plone Image Editor terms"
    "property=og:description": "Glossary of Plone Image Editor terms"
    "property=og:title": "Glossary"
    "keywords": "Plone, Plone Image Editor, glossary"
---

# Glossary

```{glossary}
Alpha mask
    A PNG or WebP image stored in an image layer's `alphaMask` property whose alpha channel determines which pixels of the layer's source image are visible or transparent. Created by AI background removal, the magic wand, or the eraser/restore brush.

Aurora
    Plone's next-generation React 19 frontend (`@plone/aurora`). Supported via `@plone-collective/aurora-image-editor`.

Design
    The JSON document stored in a content item's `image_design` field describing the canvas size, background color, and every image, text, and shape layer so the image can be reopened and edited again non-destructively.

MyST
    Markedly Structured Text, the Markdown flavor used by Sphinx to build this documentation.

Plone
    Open-source enterprise CMS built on Python, paired with Volto or Aurora frontends.

Plone Sphinx Theme
    The official Sphinx documentation theme for Plone projects.

rembg
    Optional Python AI background-removal engine (`collective.imageeditor[rembg]`) that powers the `@remove-background` endpoint using ONNX models such as `u2net`.

Volto
    Plone 6's React frontend. Supported via `@plone-collective/volto-image-editor`.
```
