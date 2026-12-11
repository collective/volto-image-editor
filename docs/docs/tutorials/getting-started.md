---
myst:
  html_meta:
    "description": "Getting started with Plone Image Editor and collective.imageeditor"
    "property=og:description": "Getting started with Plone Image Editor and collective.imageeditor"
    "property=og:title": "Getting started"
    "keywords": "Plone, Plone Image Editor, tutorial, installation"
---

# Getting started

In this tutorial you will install `@plone-collective/volto-image-editor` in a Volto project, enable `collective.imageeditor` on the Plone backend, and create a layered image that remains editable later.

## Prerequisites

- Plone 6.1 or 6.2 backend (Python 3.11–3.14)
- Volto 18 or newer (Node.js 22+ and pnpm)

## 1. Install the frontend add-on

Add `@plone-collective/volto-image-editor` to your Volto project's policy package (`packages/<policy-package>/package.json`):

```json
{
  "addons": [
    "@plone-collective/volto-image-editor"
  ],
  "dependencies": {
    "@plone-collective/volto-image-editor": "*"
  }
}
```

Install dependencies and start Volto:

```shell
pnpm install
pnpm start
```

The frontend add-on works immediately without the backend add-on (saving the flattened image). Continue to step 2 to also keep editable layers and enable AI background removal.

## 2. Install the backend add-on

Install `collective.imageeditor` in your Plone backend environment. Include the `[rembg]` extra for server-side AI background removal:

```shell
pip install "collective.imageeditor[rembg]"
```

Restart the Plone backend, open **Site Setup → Add-ons**, and activate **Image editor (`collective.imageeditor`)**.

## 3. Create your first layered image

1. Create or edit an **Image** content item in Volto.
2. Upload a PNG, JPEG, WebP, or GIF image.
3. Select **Edit image** below the preview.
4. Select **Add text** in the toolbar, type a headline, and pick a color with the Plone ColorPicker.
5. Add a shape or another image, then reorder layers using the up/down arrows or by dragging rows in the **Layers** panel.
6. Select **Save** in the editor, then save the Plone Image content item.

When you edit that content item again and select **Edit image**, all of your layers reopen intact.
