# Image editor for Volto

`@plone-collective/volto-image-editor` adds a layered, accessible image editor to the image fields of [Volto](https://github.com/plone/volto), Plone's React frontend.
Next to the image of a content item, **Edit image** opens the editor: editors add pictures, text and shapes on a canvas, crop and filter them, and save the result as the field's new image.

It is the Volto adapter of [`@plone-collective/image-editor-core`](https://www.npmjs.com/package/@plone-collective/image-editor-core).
The same editor runs in Plone Aurora with [`@plone-collective/aurora-image-editor`](https://www.npmjs.com/package/@plone-collective/aurora-image-editor).
All of them are developed in [plone-image-editor](https://github.com/collective/plone-image-editor).

## Requirements

- Volto 18 or newer.
- Optional: [`collective.imageeditor`](https://pypi.org/project/collective.imageeditor/) installed on the Plone site, to keep the layers of an image, remove backgrounds automatically, and set the editor up in a control panel.

## Install

In the `package.json` of your policy package (usually `packages/<policy-package>/package.json`):

```json
"addons": [
    "@plone-collective/volto-image-editor"
],
"dependencies": {
    "@plone-collective/volto-image-editor": "^2.0.0-alpha.0"
}
```

## What it registers

- The file widget with the **Edit image** button, for `widget: file`, `type: object`, and the `File` and `Image` field factories.
- `id: image_design`: the layers that `collective.imageeditor` keeps with an image.
- `config.settings.imageEditor`: overrides the editor's defaults, such as its tools, canvas presets, fonts and export format. The control panel of `collective.imageeditor`, when installed, has the last word on what it covers.

See the [repository's README](https://github.com/collective/plone-image-editor#readme) for the settings, theming, and upgrading from 1.x.

## License

MIT, by [Simples Consultoria](https://simplesconsultoria.com.br/).
