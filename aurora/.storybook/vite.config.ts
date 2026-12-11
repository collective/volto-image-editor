import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, type UserConfig } from 'vite';

const core = (path: string) =>
  fileURLToPath(
    new URL(`../../packages/image-editor-core/${path}`, import.meta.url),
  );

const ADDON = '@plone-collective/aurora-image-editor';
const addonDir = fileURLToPath(
  new URL('../../packages/aurora-image-editor/', import.meta.url),
);

/**
 * The Plone packages that the add-on's stories load ship their source, which
 * Vite compiles with the stories instead of pre-bundling it. Their own
 * dependencies are then only pre-bundled when they're listed, as each package
 * lists them in its `vite.extend.js` for the app. Otherwise Vite serves the
 * CommonJS among them as it is, and the stories fail to load.
 */
const PLONE_PACKAGES_WITH_DEPS = ['@plone/cmsui'];

/**
 * The dependencies of Plone packages that aren't add-ons, which Plone
 * Aurora's Vite plugin lists in the app, reached through `@plone/cmsui`.
 */
const PLONE_LIBRARY_DEPS = [
  '@plone/components > clsx',
  '@plone/components > react-aria',
  '@plone/components > react-aria-components',
  '@plone/icons > @react-aria/utils',
  '@plone/icons > @react-spectrum/utils',
  '@plone/icons > clsx',
  '@plone/quanta > @internationalized/date',
  '@plone/quanta > clsx',
  '@plone/quanta > react-aria-components',
  '@plone/quanta > react-aria-components/DropZone',
  '@plone/quanta > react-aria-components/Form',
  '@plone/quanta > react-aria-components/Group',
  '@plone/quanta > react-aria-components/Modal',
  '@plone/quanta > react-aria-components/Table',
  '@plone/quanta > react-aria-components/Tooltip',
  '@plone/quanta > react-aria-components/composeRenderProps',
  '@plone/quanta > tailwind-merge',
  '@plone/quanta > tailwind-variants',
  '@plone/quanta > usehooks-ts',
  '@plone/helpers > jotai',
  '@plone/helpers > jotai/utils',
  '@plone/helpers > jotai/vanilla',
  '@plone/helpers > jotai-optics',
].map((entry) => `@plone/cmsui > ${entry}`);

/** The `optimizeDeps.include` of a Plone package's `vite.extend.js`. */
const readPloneDeps = async (name: string): Promise<string[]> => {
  const dir = fs.realpathSync(path.join(addonDir, 'node_modules', name));
  const file = path.join(dir, 'vite.extend.js');
  if (!fs.existsSync(file)) return [];
  const extend: (config: UserConfig) => UserConfig = (
    await import(pathToFileURL(file).href)
  ).default;
  return extend({}).optimizeDeps?.include ?? [];
};

const ploneDeps = [
  ...(await Promise.all(PLONE_PACKAGES_WITH_DEPS.map(readPloneDeps))).flat(),
  ...PLONE_LIBRARY_DEPS,
  // What the add-on's own `vite.extend.ts` lists for the app, but the core,
  // whose source the stories use.
  '@plone/registry',
  // The add-on reaches the Plone packages: the app doesn't depend on them.
].map((entry) => `${ADDON} > ${entry}`);

/**
 * The Vite configuration of the Storybook, instead of the app's
 * `vite.config.ts`: the app's plugins build a React Router app, which a
 * Storybook isn't.
 */
export default defineConfig({
  plugins: [tailwindcss()],
  optimizeDeps: {
    include: ploneDeps,
  },
  resolve: {
    alias: [
      // The core's stories import its source, so the Aurora add-on's stories
      // do too, instead of its build: one copy of the core in the Storybook,
      // which reloads when the core changes, without building it.
      {
        find: /^@plone-collective\/image-editor-core$/,
        replacement: core('src/index.ts'),
      },
      {
        find: /^@plone-collective\/image-editor-core\/gif$/,
        replacement: core('src/render/gif.ts'),
      },
      {
        find: /^@plone-collective\/image-editor-core\/styles\.css$/,
        replacement: core('src/styles.css'),
      },
    ],
    // Resolve these from this app, wherever the importing file is. The
    // packages in `../packages` don't install Storybook: this app does, and
    // its Storybook builds their stories and guides. And
    // `../packages/image-editor-core` is shared with the Volto app, so its
    // `node_modules` holds the React of the last app installed: always use
    // the React of this app, as the app's `vite.config.ts` does.
    dedupe: ['react', 'react-dom', 'storybook', '@storybook/addon-docs'],
  },
});
