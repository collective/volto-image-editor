---
myst:
  html_meta:
    "description": "Set up plone-image-editor for development, check a change, and release the packages."
    "property=og:description": "Set up plone-image-editor for development, check a change, and release the packages."
    "property=og:title": "Contribute to Plone Image Editor"
    "keywords": "Plone, image editor, contributing, development, release"
---

# Contribute to Plone Image Editor

This guide shows you how to set up the repository for development, check a change, and release the packages.
The repository is [`collective/plone-image-editor`](https://github.com/collective/plone-image-editor).

(contributing-layout-label)=

## Find your way around

The repository is a [repoplone](https://github.com/plone/repoplone) monorepo.
`repository.toml` lists its components and packages, and the `Makefile` and the CI read their settings from it.

| Folder | Holds |
| --- | --- |
| `backend/` | The backend add-on `collective.imageeditor`, with its own virtual environment. |
| `volto/` | The Volto app that develops the Volto add-on, with Volto checked out in `volto/core`. |
| `aurora/` | The Plone Aurora app that develops the Aurora add-on. |
| `packages/image-editor-core/` | The editor, shared by both add-ons. |
| `packages/volto-image-editor/` | The Volto add-on. |
| `packages/aurora-image-editor/` | The Aurora add-on. |
| `docs/` | This documentation. |

The `Makefile` at the root runs the targets of each folder.
`make help` lists them.

(contributing-prerequisites-label)=

## Install the prerequisites

-   Node.js 24, with pnpm through Corepack
-   Make, Git, and [jq](https://jqlang.org/)
-   [uv](https://docs.astral.sh/uv/), for the backend and to read `repository.toml`
-   Docker, for the container images and the local stack, optionally

(contributing-install-label)=

## Install and start

```shell
git clone https://github.com/collective/plone-image-editor.git
cd plone-image-editor
make install
```

`make install` installs the backend in `backend/.venv`, both apps, and the build of the core.

Create a site once, then start the backend and a frontend, each in its own terminal session.

```shell
make backend-create-site
make backend-start
make volto-start
make aurora-start
```

The backend serves the site `Plone` at `http://localhost:8080/Plone`, with `admin` as user and password.
Volto runs at `http://localhost:3000`, and Plone Aurora at `http://localhost:3100`.

(contributing-checks-label)=

## Check a change

| Command | Checks |
| --- | --- |
| `make lint` | The backend's lint, and ESLint, Prettier, and Stylelint in both apps |
| `make format` | Fixes what `make lint` reports and can fix |
| `make test` | The backend's tests, and the unit tests of the core and both add-ons |
| `make i18n` | The messages of the Volto add-on, and the keys of the Aurora add-on |
| `make storybook-build` | Builds the Storybooks of both apps, composed, in `.storybook-build` |
| `make storybook-test` | Renders every story of the build, runs its play function, and checks its accessibility |

The Storybook is published at [`collective.github.io/plone-image-editor`](https://collective.github.io/plone-image-editor/).

(contributing-acceptance-label)=

## Run the acceptance tests

The acceptance tests of both apps use Playwright.
They run against the acceptance server of `collective.imageeditor`, which `make acceptance-backend-start` starts from `backend/` on port 55001.

```shell
make -C volto install-acceptance
make acceptance-backend-start
make acceptance-volto-dev-start
make acceptance-volto-test
```

`make acceptance-aurora-dev-start` and `make acceptance-aurora-test` do the same for Plone Aurora.

(contributing-news-label)=

## Add a news fragment

Each change needs a news fragment in the `news/` folder of the package it changes.
Changes to the repository itself go in the root `news/` folder.

| Package | Folder |
| --- | --- |
| `collective.imageeditor` | `backend/news/` |
| `@plone-collective/volto-image-editor` | `packages/volto-image-editor/news/` |
| `@plone-collective/aurora-image-editor` | `packages/aurora-image-editor/news/` |
| `@plone-collective/image-editor-core` | `packages/image-editor-core/news/` |

Name the fragment after its issue and type, such as `37.feature`.
A change without an issue takes a `+` and a short name, such as `+smooth.feature`.
The types are `breaking`, `feature`, `bugfix`, `internal`, and `documentation`.
The folders of the packages also take `tests`.

`uvx --prerelease=allow repoplone changelog check` lists the folders that still need a fragment.

(contributing-stack-label)=

## Run the local stack

`docker-compose.yml` runs the backend image and both frontend images behind Traefik.

```shell
make stack-start
make stack-create-site
```

Volto then answers at `http://plone-image-editor.localhost`, and Plone Aurora at `http://aurora.plone-image-editor.localhost`.
`make stack-rm` removes the stack and its data.

(contributing-release-label)=

## Release the packages

The four packages share one version, in `version.txt`.
A maintainer cuts a release with repoplone.

```shell
uvx repoplone@2.0.0a3 release --dry-run a
uvx repoplone@2.0.0a3 release a
```

The first command shows the next alpha without committing, tagging, or publishing.
The second sets the version in every package, builds the changelogs from the news fragments, tags the release, and creates it on GitHub.

Publishing the GitHub release runs the `release.yml` workflow.
It publishes `collective.imageeditor` to PyPI, and the core and both add-ons to npm, the core first.
Both registries use trusted publishing for this repository, the `release.yml` workflow, and the `release` environment.
