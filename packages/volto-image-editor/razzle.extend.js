const path = require('path');

const plugins = (defaultPlugins) => defaultPlugins;

/**
 * Bundles the React of the Volto project with the editor's core.
 *
 * The core imports React as a peer dependency. When the core is a workspace
 * package shared with another app, as in this repository, whose Plone Aurora
 * app uses React 19, its `node_modules` may hold that app's React, and the
 * editor would then run with a second copy of React. Resolving `react` and
 * `react-dom` from this add-on gives the one Volto uses everywhere.
 */
const modify = (config) => {
  const resolve = (name) =>
    path.dirname(
      require.resolve(`${name}/package.json`, { paths: [__dirname] }),
    );
  config.resolve.alias = {
    ...config.resolve.alias,
    react: resolve('react'),
    'react-dom': resolve('react-dom'),
  };
  return config;
};

module.exports = { plugins, modify };
