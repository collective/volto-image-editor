import { defineConfig } from 'vitest/config';
import voltoVitestConfig from '@plone/volto/vitest.config.mjs';
import path from 'path';

// This package lives in `packages/`, outside the Volto app in `volto/`, so Vite
// finds no workspace above it and serves only this package's files. Allow the
// whole repository: the Volto app (Volto in `volto/core`, `node_modules`) and
// the other packages.
const server = {
  fs: {
    allow: [path.resolve(__dirname, '../..')],
  },
};

export default defineConfig({
  ...voltoVitestConfig,
  server,
  resolve: {
    alias: {
      '@plone/volto': path.resolve(
        __dirname,
        '../../volto/core/packages/volto/src',
      ),
    },
  },
});
