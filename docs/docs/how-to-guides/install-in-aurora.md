---
myst:
  html_meta:
    "description": "Install the image editor in a Plone Aurora site, with or without collective.imageeditor."
    "property=og:description": "Install the image editor in a Plone Aurora site, with or without collective.imageeditor."
    "property=og:title": "Install in a Plone Aurora site"
    "keywords": "Plone, Aurora, image editor, installation, collective.imageeditor"
---

# Install in a Plone Aurora site

This guide shows you how to add the image editor to the image fields of a {term}`Aurora` site.
The add-on is `@plone-collective/aurora-image-editor`.

(install-in-aurora-requirements-label)=

## Requirements

-   Plone Aurora with `@plone/cmsui`, which uses React 19.
-   Optionally, `collective.imageeditor` installed and activated on the Plone site.

The add-on works without `collective.imageeditor`.
The editor then uses its defaults, saves the flattened image only, and offers no background removal.

(install-in-aurora-package-label)=

## Add the package

Add the package to the dependencies of the Aurora app.
In the Aurora repository, the app is `apps/aurora/package.json`.

```json
"@plone-collective/aurora-image-editor": "^2.0.0-alpha.0"
```

When the add-on is a package of your project's workspace, for example checked out with mrs-developer into `packages/`, use `"workspace:*"` as its version.

(install-in-aurora-registry-label)=

## Register the add-on

List the add-on in the app's `registry.config.ts`, after `@plone/cmsui`.
Its image widget then replaces the one of the CMS UI.

```ts
const addons = [
  '@plone/cmsui',
  '@plone-collective/aurora-image-editor',
];
```

Restart the app with `pnpm start`.
The start command regenerates the loaders of the add-ons.

(install-in-aurora-backend-label)=

## Install the backend add-on

Install `collective.imageeditor` on the Plone backend to keep the layers of an image, remove backgrounds, and set the editor up in a control panel.
{doc}`install-and-configure` shows how.

The add-on reaches the backend through three resource routes of the Aurora app.
The browser calls them instead of the REST API, and they use the Plone client of the request, with the user's credentials.

| Route | Calls |
| --- | --- |
| `GET /@image-editor-settings` | `@image-editor-settings` of the site |
| `POST /@image-editor-remove-background/<content path>` | `<content path>/@remove-background` |
| `GET /@image-editor-asset/<content path>/@@image-design-asset/<sha256>` | the picture of a layer stored with a design |

(install-in-aurora-check-label)=

## Check the installation

1.  Log in, and open the edit form of an Image at `/@@edit/<path>`.
1.  Select {guilabel}`Edit image` below the image field.

The editor opens over the page.
With `collective.imageeditor`, the form also shows the {guilabel}`Image design` field, which tells how many layers the image keeps.

The control panel of `collective.imageeditor` is at `/@@controlpanel/image-editor` in Plone Aurora.
