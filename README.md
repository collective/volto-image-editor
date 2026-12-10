# Volto Image Editor (@plone-collective/volto-image-editor)

A layered, accessible image editor for Plone: images, text and shapes on a canvas, right in the image fields of your content.

[![npm](https://img.shields.io/npm/v/@plone-collective/volto-image-editor)](https://www.npmjs.com/package/@plone-collective/volto-image-editor)
[![](https://img.shields.io/badge/-Storybook-ff4785?logo=Storybook&logoColor=white&style=flat-square)](https://collective.github.io/volto-image-editor/)
[![Code analysis checks](https://github.com/collective/volto-image-editor/actions/workflows/main.yml/badge.svg)](https://github.com/collective/volto-image-editor/actions/workflows/main.yml)

## ✨ Features

Next to the image of a content item, **Edit image** opens the editor over the page. In it, editors can:

- add **layers**: pictures from their computer (choose, drop or paste them) or from the site, **text**, and **shapes** (rectangle, ellipse, triangle, arrow, line, star);
- **move, resize and rotate** a layer on the canvas, with snapping guides, or type its exact position, size and angle;
- **crop** a picture, freely or to a ratio (1:1, 4:3, 16:9…), flip it, turn it, round its corners or cut it as a circle;
- **adjust** a picture's brightness, contrast, saturation, hue and blur;
- **erase or restore backgrounds** interactively with the **magic wand** (by color tolerance) and **brush/eraser** (circle or square), stored non-destructively in `alphaMask`;
- style text: font, size, line height, bold, italic, underline, strikethrough, alignment, color and highlight using Plone's `@plone/components` color picker;
- set the canvas size (with presets such as Square, Story or Open Graph), its color, or make it transparent;
- order layers (with visible up/down arrows, drag-and-drop, or `Alt+Arrow`), hide, lock, duplicate and delete layers; **undo and redo** every change;
- save as PNG, JPEG, WebP or **animated GIF** (preserving multi-frame animation, delays and transparency), in the format of the original by default;
- with the [`collective.imageeditor`](backend/README.md) backend add-on: **edit the layers again** later (including `alphaMask`), **remove the background** automatically with AI (`rembg`, enabled by default when installed), and set the editor up from a **control panel**.

### ♿ Accessibility

The editor is built to be used without a mouse and with a screen reader:

- it is a native modal dialog: the focus stays in it, Escape closes it, and the focus goes back to the button that opened it;
- the layers list is the keyboard way to select a layer; the arrow keys move the selected layer (Shift for bigger steps), Alt with an arrow moves it in the stack, Delete removes it, Control+Z and Control+Shift+Z undo and redo;
- the crop frame moves with the arrow keys and resizes with Alt and an arrow; Enter applies the crop, Escape cancels it;
- every control has a visible label, every icon button a name and a tooltip, and every action is announced in a live region;
- it follows `prefers-reduced-motion` and forced colors, and works at phone width;
- it has no axe-core violations (WCAG 2.2 AA and best practices) in its main states.

### 🪶 Small

The editor has no runtime dependencies besides React: no cropper, canvas or icon library. Volto loads it in its own chunk only when an editor clicks **Edit image**, so the pages of your site do not grow. In a production build of Volto 19, that chunk is about 24 kB of JavaScript and 3 kB of CSS (gzipped).

## 🧩 How it is made

This repository holds four packages, released together in the same version:

| Package | What it is |
| --- | --- |
| [`@plone-collective/image-editor-core`](packages/image-editor-core) | The editor itself: React, plain CSS, its own translations. It knows nothing of Volto or Aurora. |
| [`@plone-collective/volto-image-editor`](packages/volto-image-editor) | The Volto add-on: the file widget with the editor, and the settings and services of the site. |
| [`@plone-collective/aurora-image-editor`](packages/aurora-image-editor) | The add-on for [Aurora](https://github.com/plone/aurora), Plone's next frontend. |
| [`collective.imageeditor`](backend) | The Plone backend add-on: keeps the layers, removes backgrounds, and has the control panel. |

The frontend add-ons work without the backend add-on: the editor then saves the flattened image only.

## 🚀 Installation

> **Note:** This add-on requires Volto 18 or newer.

In the `package.json` of your policy package (usually `packages/<policy-package>/package.json`):

```json
"addons": [
    "@plone-collective/volto-image-editor"
],
"dependencies": {
    "@plone-collective/volto-image-editor": "*"
}
```

Then, to keep the layers and offer background removal, install the backend add-on in your Plone backend and activate it in the site's add-ons control panel:

```shell
pip install collective.imageeditor
# with background removal (it downloads a model of about 170 MB on first use):
pip install "collective.imageeditor[rembg]"
```

See the [backend's README](backend/README.md) for its settings and services.

## ⚙️ Configuration

Site administrators set the editor up in **Site Setup → Image editor**, with the backend add-on: canvas presets, fonts, the output format and quality, the largest canvas, and whether background removal is on.

Developers can change the editor's defaults in `config.settings.imageEditor`. The site's control panel has the last word on the settings it covers.

```typescript
import type { ConfigType } from '@plone/registry';

function applyConfig(config: ConfigType) {
  config.settings.imageEditor = {
    ...config.settings.imageEditor,
    // Turn tools off.
    tools: { shapes: false, backgroundRemoval: false },
    // Offer these sizes for a new canvas.
    canvasPresets: [
      { label: 'Banner', width: 1600, height: 400 },
      { label: 'Card', width: 800, height: 600 },
    ],
    // Fonts the site loads.
    fonts: ['"Open Sans", sans-serif', 'Georgia, serif'],
    exportFormat: 'image/webp',
    exportQuality: 85,
  };
  return config;
}
```

| Setting | Description | Default |
| --- | --- | --- |
| `tools` | Turn off any of `images`, `text`, `shapes`, `crop`, `filters`, `backgroundRemoval`. | all on |
| `canvasPresets` | Sizes offered for the canvas: `{ label, width, height }`. | Square, Landscape 16:9, Portrait 4:5, Story 9:16, Banner, Open Graph |
| `fonts` | CSS `font-family` values offered for text. | five system fonts |
| `colors` | Palette swatches offered first in color pickers. | 14 Plone/Volto colors |
| `exportFormat` | `auto` (the format of the original), `image/png`, `image/jpeg`, `image/webp` or `image/gif`. | `auto` |
| `exportQuality` | Quality of JPEG and WebP, from 1 to 100. | `92` |
| `maxCanvasSize` | Longest side, in pixels, of the canvas and of an added picture. | `4096` |
| `zoomSteps` | The zoom levels of the zoom buttons. | 10% to 400% |
| `nudge`, `bigNudge` | Pixels an arrow key moves a layer, without and with Shift. | `1`, `10` |
| `snapTolerance` | Screen pixels within which a moved layer snaps to a guide. | `6` |

### Theming

The editor's colors and sizes are CSS custom properties on `.ie-editor`, such as `--ie-accent`, `--ie-bg`, `--ie-panel-bg`, `--ie-border`, `--ie-text` and `--ie-side-width`. Override them in your theme:

```css
.ie-editor {
  --ie-accent: #8a1538;
  --ie-accent-soft: #f6e8ec;
  --ie-accent-strong: #6d102c;
}
```

## ⬆️ Upgrading from 1.x

- The cropper is replaced by the layered editor, and `react-advanced-cropper` is no longer a dependency.
- The settings of the old cropper in `config.settings.imageEditor` (`aspectRatio`, `imageRestriction`, `stencilType`, `minWidth`, `minHeight`, `maxCropWidth`, `maxCropHeight`, `scalable`, `stencilGrid`, `minScale`, `maxScale`) are gone. Crop ratios are chosen in the editor; see [Configuration](#️-configuration) for the new settings.
- The file widget is registered as before (`widget.file`, `type.object`), and now also for the `File` and `Image` field factories.
- Customizations (shadows) of the old editor's components must be removed.

## 🌐 Aurora

[`@plone-collective/aurora-image-editor`](packages/aurora-image-editor) brings the same editor to Aurora. The editor is the same code: only the glue to each frontend differs, so both stay in step. See its README to install it.

## 🛠️ Development

The repository is a monorepo, managed with [repoplone](https://pypi.org/project/repoplone/) and described in `repository.toml`:

| Folder | What it is |
| --- | --- |
| `packages/` | The packages: `image-editor-core`, `volto-image-editor`, and `aurora-image-editor`. |
| `volto/` | The Volto app that develops the Volto add-on and the core: its own pnpm workspace, with Volto 19 checked out in `volto/core` by `mrs-developer`. |
| `aurora/` | The Plone Aurora app that develops the Aurora add-on: its own pnpm workspace, with React 19 and the released Aurora packages. |
| `backend/` | The backend add-on, `collective.imageeditor`, with its own virtual environment. |

The root `Makefile` runs the targets of each folder: `make help` lists them.

### 📋 Prerequisites

- An [operating system](https://6.docs.plone.org/install/create-project-cookieplone.html#prerequisites-for-installation) that runs all the requirements mentioned.
- [nvm](https://6.docs.plone.org/install/create-project-cookieplone.html#nvm), [Node.js and pnpm](https://6.docs.plone.org/install/create-project.html#node-js) 22 or newer
- [Make](https://6.docs.plone.org/install/create-project-cookieplone.html#make), [Git](https://6.docs.plone.org/install/create-project-cookieplone.html#git), and [jq](https://jqlang.org/)
- [uv](https://docs.astral.sh/uv/), for the backend and to read `repository.toml`
- [Docker](https://docs.docker.com/get-started/get-docker/), for the acceptance backend (optional)

### 📦 Installation

```shell
git clone https://github.com/collective/volto-image-editor.git
cd volto-image-editor
make install                 # the backend add-on in backend/.venv, and the Volto and Aurora apps, with the core's build
```

### 🚦 Start developing

```shell
make backend-create-site     # once: a site at http://localhost:8080/Plone (admin/admin)
make backend-start           # the backend, with collective.imageeditor
make volto-start             # Volto at http://localhost:3000
make aurora-start            # Plone Aurora at http://localhost:3100
pnpm -C volto dev:core       # rebuilds the core when it changes
```

### ✅ Checks

```shell
make lint                    # the backend's lint, and ESLint, Prettier and Stylelint in both apps (and tsc in the Volto app)
make format
make test                    # the backend's tests, and the unit tests of the core and both add-ons
make i18n                    # the Volto add-on's messages, and a check of the Aurora add-on's
make -C aurora typecheck     # tsc on the Aurora app and add-on
make storybook-start         # both apps' Storybooks, composed, on port 6106
make storybook-build         # both, composed, in .storybook-build
make storybook-test          # every story of the build: render, play functions, accessibility
```

The Storybook is the Aurora app's: the guides, the core's stories and the Aurora add-on's, with the Volto app's Storybook shown in it as a reference.
See its guide **Working on this Storybook**.

The core's own texts are in `packages/image-editor-core/src/i18n/locales/`, one JSON file per language; a unit test checks that every language has every message.

Each change needs a news fragment in the `news/` folder of the package it changes, or in the root `news/` folder for the repository itself.
`uvx --prerelease=allow repoplone changelog check` tells which are missing.

### 🧪 Acceptance tests

```shell
make -C volto install-acceptance  # the Playwright browser
make acceptance-backend-start     # a Plone acceptance backend on port 55001
make acceptance-volto-dev-start
make acceptance-volto-test        # or make -C volto ci-acceptance-test, headless
make acceptance-aurora-dev-start  # the same, for Plone Aurora on port 3100
make acceptance-aurora-test
```

### 🚢 Releases

The four packages share one version, in `version.txt`: `2.0.0a1` for the backend, `2.0.0-alpha.1` for the npm packages.
A maintainer cuts a release with [repoplone](https://github.com/plone/repoplone), which sets that version in every package, builds the changelogs from the news fragments, tags the release and creates it on GitHub:

```shell
uvx repoplone@2.0.0a3 release --dry-run a   # the next alpha, without committing, tagging or publishing
uvx repoplone@2.0.0a3 release a
```

Publishing the GitHub release runs the `release.yml` workflow, which publishes `collective.imageeditor` to PyPI, and the core and both add-ons to npm, the core first.
Both registries use trusted publishing: each package needs a trusted publisher for this repository, the `release.yml` workflow and the `release` environment.
A pre-release goes to the npm dist-tag named after it, such as `alpha`.

## 📄 License

The frontend packages are licensed under the MIT license; the backend add-on under the GPL version 2.

## 🙏 Credits and Acknowledgements

The development of this add-on was supported by:

<div style="text-align:center;">
    <div>
        <img src="https://raw.githubusercontent.com/collective/volto-image-editor/refs/heads/main/docs/docs/_static/ifpb-icon.svg" height="50px" style="max-height:50px">
        <h3>Instituto Federal da Paraíba</h3>
    </div>
    <div>
        <img src="https://raw.githubusercontent.com/collective/volto-image-editor/refs/heads/main/docs/docs/_static/logo-simples.svg"  height="50px" style="max-height:50px">
        <h3>Simples Consultoria</h3>
    </div>
</div>

The layered editor brings together the original volto-image-editor, the text, shapes and background removal of volto-image-editor-plus, and the designer of collective-certificates.
