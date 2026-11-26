# Image editor for Plone Aurora

`@plone-collective/aurora-image-editor` adds a layered, accessible image editor to the image fields of [Plone Aurora](https://github.com/plone/aurora).
Editors open an image from its field, add pictures, text, and shapes on a canvas, crop and filter them, and save the result as the field's new image.

It is the Aurora adapter of [`@plone-collective/image-editor-core`](../image-editor-core), the host-neutral editor that the Volto add-on [`@plone-collective/volto-image-editor`](../volto-image-editor) also uses.

## Features

- An **Edit image** button below the CMS UI's file widget, for PNG, JPEG, WebP, and animated GIF images (preserving multi-frame GIF animation on export).
  The editor and its styles load only when an editor opens it.
- Interactive client-side **magic wand** (erase/restore by color tolerance) and **brush/eraser** background masking stored non-destructively in `alphaMask`, plus visible layer reorder arrows and drag-and-drop.
- With the [`collective.imageeditor`](../../backend) backend add-on:
  - the layers of an Image (including `alphaMask`) are kept in its `image_design` field, so the next edit starts from them;
  - the `image_design` field shows how many layers the image keeps, with a **Forget the layers** button;
  - the editor removes the background of pictures automatically with AI (`rembg`, enabled by default when installed);
  - the site's control panel sets the canvas presets, fonts, export format and quality, and size limits.
- Pictures from the site: the editor searches the site's images and adds them as layers.
- The interface of the add-on is translated to English, German, Spanish, Italian, and Brazilian Portuguese; the editor ships its own translations.

The add-on works without `collective.imageeditor`: the editor then uses its defaults, saves the flattened image only, and offers no background removal.

## Requirements

- Plone Aurora with `@plone/cmsui` (React 19).
- Optional: `collective.imageeditor` installed on the Plone site.

## Install

In a Plone Aurora project, add the package to the dependencies of the app (`apps/aurora/package.json` in the Aurora repository):

```json
"@plone-collective/aurora-image-editor": "^1.0.0-alpha.0"
```

If the add-on is a package of the project's workspace (for example checked out with mrs-developer into `packages/`), use `"@plone-collective/aurora-image-editor": "workspace:*"` instead.

Then list it in the app's `registry.config.ts`, **after** `@plone/cmsui`, so its image widget replaces the CMS UI's:

```ts
const addons = [
  // ...
  '@plone/cmsui',
  // ...
  '@plone-collective/aurora-image-editor',
];
```

Restart the app: `pnpm start` regenerates the add-on loaders.

## What it registers

Widgets (`index.ts`, `config/widgets.ts`):

- `factory: Image`: the CMS UI's `FileWidget` with the **Edit image** button.
  Only the `image` field keeps its layers; other image fields, such as a lead image, are edited without them.
- `id: image_design` and `widget: image_design`: the layers kept with the image.

Resource routes (`config/routes.ts`), which the browser calls instead of the REST API.
They use the Plone client of the request, with the user's credentials.

| Route                                                                   | Does                                                                                                                                              |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /@image-editor-settings`                                           | The editor's settings of the site, from `@image-editor-settings`. Without the backend add-on, `null` with its status.                             |
| `POST /@image-editor-remove-background/<content path>`                  | `{"image": "<data URL>"}` to `<content path>/@remove-background`; its errors (503 when it is off, 413 when the image is too large) are passed on. |
| `GET /@image-editor-asset/<content path>/@@image-design-asset/<sha256>` | Streams a picture stored with a design from the backend. Any other path is a 404.                                                                 |

The editor also uses the CMS UI's `@search` route to find the site's images, and loads `@@images` URLs through the frontend, as Aurora serves them.

Server configuration (`config/server.ts`): a `clientEndpoints` utility that adds `getImageEditorSettings` and `removeImageBackground` to the Plone client.

Settings: `config.settings.imageEditor` overrides the editor's defaults, such as its tools or zoom steps:

```ts
config.settings.imageEditor = {
  tools: {
    images: true,
    text: true,
    shapes: false,
    crop: true,
    filters: true,
    backgroundRemoval: true,
  },
};
```

The control panel of `collective.imageeditor`, when installed, has the last word on what it covers.

Styles: `styles/cmsui.css`, a few rules for the widgets in the CMS UI. Vite: `vite.extend.ts` pre-bundles the editor's core in development.

## How the layers are saved

When the editor saves, the widget replaces the image with the flattened result, and writes the layers to the form's `image_design` field.
The pictures of the layers are sent as data URLs, except those the server already stores, which are sent back as their `@@image-design-asset` URLs.
`collective.imageeditor` stores the new pictures and answers with their URLs.

Choosing another file, or removing it, empties `image_design`: the old layers no longer match the image.

## Development

This package needs React 19 and the Aurora packages, so it is not part of this repository's pnpm workspace.
Develop it inside an Aurora checkout:

1.  Create a worktree of Aurora next to this repository, for example `git -C ../aurora worktree add ../aurora-image-editor -b image-editor-addon-test main`.
2.  In the worktree's `pnpm-workspace.yaml`, add this package to `packages`, link the core, and let the add-on's `@plone` peers resolve to the workspace:

    ```yaml
    packages:
      # ...
      - '../volto-image-editor/packages/aurora-image-editor'

    linkWorkspacePackages: true
    preferWorkspacePackages: true

    overrides:
      '@plone-collective/image-editor-core': 'file:../volto-image-editor/packages/image-editor-core'
    ```

3.  Add `"@plone-collective/aurora-image-editor": "workspace:*"` to `apps/aurora/package.json` and the add-on to `apps/aurora/registry.config.ts`.
4.  Build the core (`pnpm --filter @plone-collective/image-editor-core build` in this repository), then run `pnpm install` and `pnpm build:deps` in the worktree.
    The core is copied on install: run `pnpm install` again after rebuilding it.
5.  In this package:

    ```shell
    pnpm test --run    # Vitest
    pnpm check:ts      # TypeScript
    ```

6.  Start Aurora against a Plone site, in `apps/aurora`:

    ```shell
    PLONE_API_PATH=http://localhost:8080/Plone pnpm exec react-router dev --port 3002
    ```

    Edit an Image at `http://localhost:3002/@@edit/<path>`, in the **Content** tab.

`pnpm check:ts` uses `tsconfig.check.json`, which types `@plone/aurora/app/middleware.server` with `types/aurora-middleware.d.ts`: the app's own module only type checks inside the app.

## License

MIT, by [Simples Consultoria](https://simplesconsultoria.com.br/).
