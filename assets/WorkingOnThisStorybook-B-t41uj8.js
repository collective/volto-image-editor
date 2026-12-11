import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{n as t}from"./iframe-BOoa_ELv.js";import{i as n,r}from"./react-iHNyx19b.js";import{a as i,o as a}from"./blocks-hYcjyPjR.js";function o(e){let t={a:`a`,code:`code`,h1:`h1`,h2:`h2`,h3:`h3`,li:`li`,p:`p`,pre:`pre`,strong:`strong`,table:`table`,tbody:`tbody`,td:`td`,th:`th`,thead:`thead`,tr:`tr`,ul:`ul`,...n(),...e.components};return(0,c.jsxs)(c.Fragment,{children:[(0,c.jsx)(i,{title:`Guides/Working on this Storybook`}),`
`,(0,c.jsx)(t.h1,{id:`working-on-this-storybook`,children:`Working on this Storybook`}),`
`,(0,c.jsxs)(t.p,{children:[`Each app of the repository has a Storybook, and this one, the Aurora app's, shows the Volto app's as a `,(0,c.jsx)(t.strong,{children:`reference`}),`: it lists its stories in the sidebar, and shows each story in a frame loaded from the Volto app's Storybook.`]}),`
`,(0,c.jsxs)(t.table,{children:[(0,c.jsx)(t.thead,{children:(0,c.jsxs)(t.tr,{children:[(0,c.jsx)(t.th,{children:`Storybook`}),(0,c.jsx)(t.th,{children:`Configuration`}),(0,c.jsx)(t.th,{children:`Stories`}),(0,c.jsx)(t.th,{children:`Storybook`}),(0,c.jsx)(t.th,{children:`Bundler`}),(0,c.jsx)(t.th,{children:`React`}),(0,c.jsx)(t.th,{children:`Development port`})]})}),(0,c.jsxs)(t.tbody,{children:[(0,c.jsxs)(t.tr,{children:[(0,c.jsx)(t.td,{children:`The Aurora app's, this one`}),(0,c.jsx)(t.td,{children:(0,c.jsx)(t.code,{children:`aurora/.storybook`})}),(0,c.jsx)(t.td,{children:`The guides, the core, the Aurora add-on`}),(0,c.jsx)(t.td,{children:`10`}),(0,c.jsx)(t.td,{children:`Vite`}),(0,c.jsx)(t.td,{children:`19`}),(0,c.jsx)(t.td,{children:(0,c.jsx)(t.code,{children:`6106`})})]}),(0,c.jsxs)(t.tr,{children:[(0,c.jsx)(t.td,{children:`The Volto app's`}),(0,c.jsx)(t.td,{children:(0,c.jsx)(t.code,{children:`volto/.storybook`})}),(0,c.jsx)(t.td,{children:`The Volto add-on`}),(0,c.jsx)(t.td,{children:`Volto's, 8`}),(0,c.jsx)(t.td,{children:`webpack`}),(0,c.jsx)(t.td,{children:`18`}),(0,c.jsx)(t.td,{children:(0,c.jsx)(t.code,{children:`6006`})})]})]})]}),`
`,(0,c.jsxs)(t.p,{children:[`A Storybook builds stories with one bundler and one React.
The Volto add-on needs Volto's webpack configuration and React 18; the Aurora add-on needs Vite, Tailwind, and React 19.
So each app builds its add-on's stories, and this Storybook only reads what the Volto app's publishes: its `,(0,c.jsx)(t.code,{children:`index.json`}),` and its story frames.
They share no code at build time, so each can upgrade Storybook, its bundler, or React on its own.`]}),`
`,(0,c.jsx)(t.p,{children:`The core's stories and the guides are in this Storybook, because they're written for Storybook 10.
The core knows neither frontend, so it renders here with React 19, and in the Volto add-on's stories with React 18.`}),`
`,(0,c.jsx)(t.h2,{id:`where-the-files-are`,children:`Where the files are`}),`
`,(0,c.jsx)(t.pre,{children:(0,c.jsx)(t.code,{children:`aurora/.storybook/                      the configuration of this Storybook
aurora/scripts/test-storybooks.mjs      the stories' tests
volto/.storybook/                       the configuration of the Volto app's Storybook
packages/image-editor-core/.storybook/    the guides, and the data and test helpers of the core's stories
packages/aurora-image-editor/.storybook/  the setup, data and test helpers of the Aurora add-on's stories
`})}),`
`,(0,c.jsxs)(t.p,{children:[`Each story sits next to its component, in `,(0,c.jsx)(t.code,{children:`*.stories.tsx`}),`.
This Storybook doesn't use the app's `,(0,c.jsx)(t.code,{children:`vite.config.ts`}),`, which builds a React Router app, but its own, in `,(0,c.jsx)(t.code,{children:`aurora/.storybook/vite.config.ts`}),`.`]}),`
`,(0,c.jsx)(t.h2,{id:`run-it`,children:`Run it`}),`
`,(0,c.jsx)(t.p,{children:`In the repository's root:`}),`
`,(0,c.jsx)(t.pre,{children:(0,c.jsx)(t.code,{className:`language-console`,children:`make storybook-start
`})}),`
`,(0,c.jsxs)(t.p,{children:[`It starts the Volto app's Storybook, waits for it, then starts this one.
Open `,(0,c.jsx)(t.code,{children:`http://localhost:6106`}),`, and stop both with `,(0,c.jsx)(`kbd`,{children:`Ctrl`}),`+`,(0,c.jsx)(`kbd`,{children:`C`}),`.`]}),`
`,(0,c.jsx)(t.p,{children:`This Storybook checks its reference when it starts: if the Volto app's Storybook was not up yet, its section shows an error until you restart this one.`}),`
`,(0,c.jsxs)(t.p,{children:[`To work on the core or the Aurora add-on alone, start this Storybook without the reference: `,(0,c.jsx)(t.code,{children:`make storybook-start`}),` in `,(0,c.jsx)(t.code,{children:`aurora/`}),`.
For the Volto add-on alone, run `,(0,c.jsx)(t.code,{children:`make storybook-start`}),` in `,(0,c.jsx)(t.code,{children:`volto/`}),`.`]}),`
`,(0,c.jsxs)(t.p,{children:[`The stories of the Aurora add-on import the core's source, as the core's stories do, instead of its build: `,(0,c.jsx)(t.code,{children:`aurora/.storybook/vite.config.ts`}),` points the core's package name to `,(0,c.jsx)(t.code,{children:`packages/image-editor-core/src`}),`.
So this Storybook has one copy of the core, which reloads when you change it, and needs no build of the core.`]}),`
`,(0,c.jsx)(t.p,{children:`Both Storybooks in development take a lot of memory, the Volto one most of all.
To browse the stories without changing them, build them instead.`}),`
`,(0,c.jsx)(t.h2,{id:`build-it`,children:`Build it`}),`
`,(0,c.jsx)(t.p,{children:`In the repository's root:`}),`
`,(0,c.jsx)(t.pre,{children:(0,c.jsx)(t.code,{className:`language-console`,children:`make storybook-build
`})}),`
`,(0,c.jsx)(t.p,{children:`Each Storybook builds on its own, and the Volto app's goes in a folder inside this one's:`}),`
`,(0,c.jsx)(t.pre,{children:(0,c.jsx)(t.code,{children:`.storybook-build/         the Aurora app's Storybook
.storybook-build/volto/   the Volto app's Storybook
`})}),`
`,(0,c.jsxs)(t.p,{children:[`This Storybook finds its reference at `,(0,c.jsx)(t.code,{children:`./volto`}),`, so one static server serves both, from one address:`]}),`
`,(0,c.jsx)(t.pre,{children:(0,c.jsx)(t.code,{className:`language-console`,children:`python3 -m http.server -d .storybook-build 6100
`})}),`
`,(0,c.jsxs)(t.p,{children:[(0,c.jsx)(t.code,{children:`make storybook-build`}),` in an app's folder builds that app's Storybook alone, in its `,(0,c.jsx)(t.code,{children:`.storybook-build`}),`.`]}),`
`,(0,c.jsx)(t.h2,{id:`add-stories`,children:`Add stories`}),`
`,(0,c.jsxs)(t.ul,{children:[`
`,(0,c.jsxs)(t.li,{children:[`Write a story next to its component, in `,(0,c.jsx)(t.code,{children:`*.stories.tsx`}),`.`]}),`
`,(0,c.jsx)(t.li,{children:`Each app's Storybook takes the stories of its own add-on; this one also takes the core's.`}),`
`,(0,c.jsxs)(t.li,{children:[`Use the shared data: `,(0,c.jsx)(t.code,{children:`packages/image-editor-core/.storybook/fixtures.ts`}),`, which the Aurora add-on's `,(0,c.jsx)(t.code,{children:`.storybook/fixtures.tsx`}),` exports too, and the same pictures and designs in the Volto add-on's stories.
Both Storybooks show the same editor, so their stories compare side by side.`]}),`
`,(0,c.jsxs)(t.li,{children:[`Give each story the name of its case in the other Storybook: `,(0,c.jsx)(t.code,{children:`WithLayers`}),`, `,(0,c.jsx)(t.code,{children:`FromAnImage`}),`, `,(0,c.jsx)(t.code,{children:`InPortuguese`}),`, `,(0,c.jsx)(t.code,{children:`TransparentCanvas`}),`, and so on.
This Storybook puts the core's under `,(0,c.jsx)(t.strong,{children:`Core`}),` and the Aurora add-on's under `,(0,c.jsx)(t.strong,{children:`Aurora add-on`}),`, so a story's own title is the same as in the Volto app's: `,(0,c.jsx)(t.code,{children:`Image Editor/Editor`}),`.`]}),`
`,(0,c.jsxs)(t.li,{children:[`A story of the Aurora add-on that opens the editor uses `,(0,c.jsx)(t.code,{children:`withSiteSettings`}),`, from its `,(0,c.jsx)(t.code,{children:`.storybook/fixtures.tsx`}),`: it answers the add-on's settings route, as the app does, with the settings of the story's `,(0,c.jsx)(t.code,{children:`siteSettings`}),` parameter.`]}),`
`,(0,c.jsxs)(t.li,{children:[`The editor opens in `,(0,c.jsx)(t.code,{children:`document.body`}),`, outside the story, so that it doesn't belong to the host's form.
A play function finds it with `,(0,c.jsx)(t.code,{children:`within(canvasElement.ownerDocument.body)`}),`, and a story that opens it checks it with `,(0,c.jsx)(t.code,{children:`a11y: { context: 'body' }`}),`.`]}),`
`,(0,c.jsxs)(t.li,{children:[`A color picker alone opens its popover in its `,(0,c.jsx)(t.code,{children:`portalContainer`}),`: give it one in the story, so the play function finds what it opens.`]}),`
`,(0,c.jsxs)(t.li,{children:[`Every story must pass the checks of the `,(0,c.jsx)(t.strong,{children:`Accessibility`}),` panel.`]}),`
`,(0,c.jsxs)(t.li,{children:[`Run the stories' tests before you push: see `,(0,c.jsx)(t.a,{href:`#test-the-stories`,children:`Test the stories`}),`.`]}),`
`]}),`
`,(0,c.jsx)(t.h2,{id:`test-the-stories`,children:`Test the stories`}),`
`,(0,c.jsxs)(t.p,{children:[`In the repository's root, after `,(0,c.jsx)(t.code,{children:`make storybook-build`}),`:`]}),`
`,(0,c.jsx)(t.pre,{children:(0,c.jsx)(t.code,{className:`language-console`,children:`make storybook-test
`})}),`
`,(0,c.jsxs)(t.p,{children:[`It runs `,(0,c.jsx)(t.code,{children:`aurora/scripts/test-storybooks.mjs`}),`, which serves `,(0,c.jsx)(t.code,{children:`.storybook-build`}),`, checks that this Storybook loads the Volto app's, then opens every story of both, alone, in Chromium.
A story fails when:`]}),`
`,(0,c.jsxs)(t.ul,{children:[`
`,(0,c.jsx)(t.li,{children:`it doesn't render, or throws;`}),`
`,(0,c.jsx)(t.li,{children:`its play function throws, or one of its assertions fails;`}),`
`,(0,c.jsx)(t.li,{children:`the page logs an error, outside the frames of another site;`}),`
`,(0,c.jsxs)(t.li,{children:[`axe finds an accessibility violation in it, with the rules the story sets in its `,(0,c.jsx)(t.code,{children:`a11y`}),` parameter.`]}),`
`]}),`
`,(0,c.jsxs)(t.p,{children:[`To test one Storybook, or with a global such as the theme, run the script in `,(0,c.jsx)(t.code,{children:`aurora/`}),`:`]}),`
`,(0,c.jsx)(t.pre,{children:(0,c.jsx)(t.code,{className:`language-console`,children:`pnpm storybook-test ../.storybook-build --book aurora --globals theme:none
`})}),`
`,(0,c.jsxs)(t.p,{children:[(0,c.jsx)(t.code,{children:`make storybook-test`}),` in `,(0,c.jsx)(t.code,{children:`aurora/`}),` tests the build of `,(0,c.jsx)(t.code,{children:`make storybook-build`}),` in `,(0,c.jsx)(t.code,{children:`aurora/`}),`.`]}),`
`,(0,c.jsxs)(t.p,{children:[`The CI builds and tests both Storybooks on every push that changes either app, a package, or the guides, and publishes them on GitHub Pages from the `,(0,c.jsx)(t.code,{children:`main`}),` branch.`]}),`
`,(0,c.jsx)(t.h3,{id:`why-a-script-and-not-storybooks-test-runner`,children:`Why a script, and not Storybook's test runner`}),`
`,(0,c.jsxs)(t.p,{children:[`The two Storybooks have two versions, and Storybook's way to run tests changed between them: the `,(0,c.jsx)(t.code,{children:`@storybook/test-runner`}),` package in Storybook 7 and 8, a Vitest add-on from Storybook 9, for Vite projects only.
Volto's Storybook builds with webpack, and has neither, nor the Accessibility add-on.
The script reads only what every version publishes: `,(0,c.jsx)(t.code,{children:`index.json`}),`, the story frames (`,(0,c.jsx)(t.code,{children:`iframe.html?id=…`}),`), and the preview's events.
So one script tests both, and keeps working when one of them is upgraded.`]}),`
`,(0,c.jsxs)(t.p,{children:[`Aurora tests the Quanta components' Storybook the same way, from its `,(0,c.jsx)(t.code,{children:`index.json`}),`, in its visual regression tests.`]}),`
`,(0,c.jsxs)(t.p,{children:[`The script uses the Aurora app's Playwright and axe-core, at the versions of Plone Aurora's catalog.
`,(0,c.jsx)(t.code,{children:`make storybook-test`}),` installs the Chromium of that Playwright version.`]}),`
`,(0,c.jsx)(t.h2,{id:`write-play-functions-that-survive-an-upgrade`,children:`Write play functions that survive an upgrade`}),`
`,(0,c.jsxs)(t.p,{children:[`A play function runs in the Storybook of its app, and that Storybook will be upgraded: this one follows Plone Aurora's, and Volto's moves with Volto.
Between major versions, Storybook moved its test helpers: `,(0,c.jsx)(t.code,{children:`@storybook/jest`}),` and `,(0,c.jsx)(t.code,{children:`@storybook/testing-library`}),` in Storybook 7, `,(0,c.jsx)(t.code,{children:`@storybook/test`}),` in 8, `,(0,c.jsx)(t.code,{children:`storybook/test`}),` from 9.
The rest of a play function, the Testing Library queries and the `,(0,c.jsx)(t.code,{children:`expect`}),` assertions, didn't change.
So keep what depends on the version small, and in one place:`]}),`
`,(0,c.jsxs)(t.ul,{children:[`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsxs)(t.strong,{children:[`Take `,(0,c.jsx)(t.code,{children:`canvas`}),` and `,(0,c.jsx)(t.code,{children:`userEvent`}),` from the play function's context`]}),`, instead of importing them.
The context has them from Storybook 9.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsxs)(t.strong,{children:[`Import `,(0,c.jsx)(t.code,{children:`expect`}),`, `,(0,c.jsx)(t.code,{children:`fn`}),` and `,(0,c.jsx)(t.code,{children:`within`}),` from the package's `,(0,c.jsx)(t.code,{children:`.storybook/test.ts`})]}),`, never from Storybook itself.
`,(0,c.jsx)(t.code,{children:`within`}),` is for what opens outside the story, such as the editor's dialog.
When the next version moves them, that file changes, and the stories don't.
An ESLint rule (`,(0,c.jsx)(t.code,{children:`no-restricted-imports`}),`, in `,(0,c.jsx)(t.code,{children:`volto/.eslintrc.js`}),` and `,(0,c.jsx)(t.code,{children:`aurora/eslint.config.mjs`}),`) forbids importing Storybook's or Testing Library's test helpers in a story.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Assert what a person sees`}),`: find elements by their role and accessible name (`,(0,c.jsx)(t.code,{children:`canvas.getByRole('button', { name: 'Add text' })`}),`), not by class names.
The assertions survive a version, a theme, and a change of markup.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Avoid what changed between versions`}),`, such as `,(0,c.jsx)(t.code,{children:`step`}),`, `,(0,c.jsx)(t.code,{children:`mount`}),`, and a story's `,(0,c.jsx)(t.code,{children:`beforeEach`}),`, unless the story needs them.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.strong,{children:`Test the behavior in Vitest too.`}),`
A play function shows a case and checks it once more; the unit tests are the main check, and don't depend on Storybook.`]}),`
`]}),`
`,(0,c.jsxs)(t.p,{children:[(0,c.jsx)(t.code,{children:`.storybook/test.ts`}),` imports the helpers, then exports them.
A re-export (`,(0,c.jsx)(t.code,{children:`export { expect } from 'storybook/test'`}),`) breaks the build: Storybook replaces `,(0,c.jsx)(t.code,{children:`storybook/test`}),` imports with the preview's own copy of the module, and its rewrite doesn't handle a re-export.`]}),`
`,(0,c.jsxs)(t.p,{children:[`The Volto add-on's stories have no play functions.
To add one, add the same module to the Volto add-on, which exports the helpers from `,(0,c.jsx)(t.code,{children:`@storybook/test`}),`, Storybook 8's package.`]}),`
`,(0,c.jsxs)(t.h3,{id:`why-not-eslint-plugin-storybook`,children:[`Why not `,(0,c.jsx)(t.code,{children:`eslint-plugin-storybook`})]}),`
`,(0,c.jsx)(t.p,{children:`Its rules check play functions well, but each version of the plugin follows one major version of Storybook, and the repository lints the stories of two: Storybook 8 in the Volto app, and 10 in the Aurora app.
It would also be one more development dependency in each app.
The rule that keeps play functions portable is which module they import from, and ESLint checks that on its own.`}),`
`,(0,c.jsx)(t.h2,{id:`keep-the-versions-in-step`,children:`Keep the versions in step`}),`
`,(0,c.jsxs)(t.p,{children:[`In each Storybook, keep `,(0,c.jsx)(t.code,{children:`storybook`}),` and every `,(0,c.jsx)(t.code,{children:`@storybook/*`}),` package at the same exact version.
A Storybook that mixes versions fails to build.`]}),`
`,(0,c.jsxs)(t.ul,{children:[`
`,(0,c.jsxs)(t.li,{children:[`The Volto app's comes with Volto, in `,(0,c.jsx)(t.code,{children:`volto/core`}),`.`]}),`
`,(0,c.jsxs)(t.li,{children:[`This one's versions are in the `,(0,c.jsx)(t.code,{children:`catalog`}),` of `,(0,c.jsx)(t.code,{children:`aurora/pnpm-workspace.yaml`}),`, as Plone Aurora's catalog has none.`]}),`
`]}),`
`,(0,c.jsxs)(t.p,{children:[`The packages don't declare Storybook: each app's Storybook builds their stories, as the Volto add-on's stories use Volto's Storybook.
So Storybook is installed once in each app, and a package that's in both apps' workspaces, such as the core, doesn't pull a second version into the other one.
For the stories and guides in `,(0,c.jsx)(t.code,{children:`packages/`}),`, this Storybook takes what they import from the Aurora app:`]}),`
`,(0,c.jsxs)(t.ul,{children:[`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.code,{children:`aurora/.storybook/vite.config.ts`}),` resolves Storybook, its documentation add-on, and React from the Aurora app, wherever the importing file is.`]}),`
`,(0,c.jsxs)(t.li,{children:[(0,c.jsx)(t.code,{children:`aurora/.storybook/tsconfig.json`}),` type-checks the stories and the files in `,(0,c.jsx)(t.code,{children:`.storybook`}),` with the Aurora app's types.
`,(0,c.jsx)(t.code,{children:`pnpm typecheck`}),` in `,(0,c.jsx)(t.code,{children:`aurora/`}),` runs it, after the app's own check.
The packages' own `,(0,c.jsx)(t.code,{children:`tsconfig.json`}),` leave their stories out.`]}),`
`]}),`
`,(0,c.jsxs)(t.p,{children:[`The tables of the guides need GitHub-flavored Markdown, which plain MDX doesn't have: `,(0,c.jsx)(t.code,{children:`aurora/.storybook/main.ts`}),` adds `,(0,c.jsx)(t.code,{children:`remark-gfm`}),`.`]}),`
`,(0,c.jsx)(t.p,{children:`The two Storybooks need not share a version: composition works across versions, and so do the tests.`})]})}function s(e={}){let{wrapper:t}={...n(),...e.components};return t?(0,c.jsx)(t,{...e,children:(0,c.jsx)(o,{...e})}):o(e)}var c;function l(){return(l=e((()=>{c=t(),r(),a()})))()}l();export{s as default};