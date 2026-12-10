const fs = require('fs');
const projectRootPath = __dirname;
const { AddonRegistry } = require('@plone/registry/addon-registry');

let coreLocation;
if (fs.existsSync(`${projectRootPath}/core`))
  coreLocation = `${projectRootPath}/core`;
else if (fs.existsSync(`${projectRootPath}/../../core`))
  coreLocation = `${projectRootPath}/../../core`;

const { registry } = AddonRegistry.init(`${coreLocation}/packages/volto`);

// Extends ESlint configuration for adding the aliases to `src` directories in Volto addons
const addonAliases = Object.keys(registry.packages).map((o) => [
  o,
  registry.packages[o].modulePath,
]);

module.exports = {
  extends: `${coreLocation}/packages/volto/.eslintrc`,
  rules: {
    'import/no-unresolved': 1,
  },
  overrides: [
    {
      // Stories import Storybook's test helpers from their package's
      // `.storybook/test` module only, so their play functions survive a
      // Storybook upgrade: see "Working on this Storybook", in the guides of
      // the Aurora app's Storybook.
      files: ['**/*.stories.@(js|jsx|ts|tsx)'],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: [
              'storybook/test',
              '@storybook/test',
              '@storybook/jest',
              '@storybook/testing-library',
              '@testing-library/dom',
              '@testing-library/react',
              '@testing-library/user-event',
            ].map((name) => ({
              name,
              message:
                "Import `expect`, `fn` and `within` from the package's `.storybook/test` module, and take `canvas` and `userEvent` from the play function's context.",
            })),
          },
        ],
      },
    },
  ],
  settings: {
    'import/resolver': {
      alias: {
        map: [
          ['@plone/volto', `${coreLocation}/packages/volto/src`],
          ['@plone/volto-slate', `${coreLocation}/packages/volto-slate/src`],
          ['@plone/registry', `${coreLocation}/packages/registry/src`],
          [
            '@plone-collective/volto-image-editor',
            '../packages/volto-image-editor/src',
          ],
          ...addonAliases,
        ],
        extensions: ['.js', '.jsx', '.ts', '.tsx', '.json'],
      },
    },
  },
};
