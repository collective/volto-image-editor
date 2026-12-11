---
myst:
  html_meta:
    "description": "Upgrade a Volto site from @plone-collective/volto-image-editor 1.x to 2.0."
    "property=og:description": "Upgrade a Volto site from @plone-collective/volto-image-editor 1.x to 2.0."
    "property=og:title": "Upgrade from 1.x to 2.0"
    "keywords": "Plone, Volto, image editor, upgrade, breaking changes"
---

# Upgrade from 1.x to 2.0

This guide shows you how to upgrade a {term}`Volto` site from `@plone-collective/volto-image-editor` 1.x to 2.0.
Version 2.0 replaces the crop dialog of 1.x with the layered image editor.

(upgrade-to-2-requirements-label)=

## Check the requirements

Version 2.0 needs Volto 18 or newer, with React 18.
The editor itself is in a new package, `@plone-collective/image-editor-core`, which the add-on installs as a dependency.

(upgrade-to-2-package-label)=

## Update the package

Change the version of the add-on in the `package.json` of your policy package.

```json
"@plone-collective/volto-image-editor": "^2.0.0-alpha.0"
```

The add-on keeps its name, and its entry in `addons` does not change.

Version 1.x needed `react-advanced-cropper` and `advanced-cropper`.
Version 2.0 needs neither.
Remove them from your project when nothing else uses them.

(upgrade-to-2-settings-label)=

## Replace the settings of the old cropper

Version 2.0 ignores these keys of `config.settings.imageEditor`:

-   `aspectRatio`
-   `imageRestriction`
-   `stencilType`
-   `minWidth`
-   `minHeight`
-   `maxCropWidth`
-   `maxCropHeight`
-   `scalable`
-   `stencilGrid`
-   `minScale`
-   `maxScale`

Remove them from the configuration of your add-ons.
Editors now choose the crop ratio in the editor.

`config.settings.imageEditor` takes the settings of the new editor, such as `tools`, `canvasPresets`, or `maxCanvasSize`.
{doc}`/reference/configuration` lists them.

(upgrade-to-2-shadows-label)=

## Remove the customizations of the old editor

Delete the shadows of the components of 1.x from your project.
The components they replaced no longer exist.

(upgrade-to-2-widgets-label)=

## Check the image fields

The file widget is registered as in 1.x, for `widget: file` and `type: object`.
Version 2.0 also registers it for the `File` and `Image` field factories.
A lead image field, for example, now has the {guilabel}`Edit image` button too.

(upgrade-to-2-backend-label)=

## Keep the layers of an image

Install the backend add-on `collective.imageeditor` to keep the layers of an image and edit them again later.
It also removes backgrounds and has a control panel.
{doc}`install-and-configure` shows how.
Without it, the editor saves the flattened image only, as 1.x did.
