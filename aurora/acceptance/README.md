# Playwright acceptance tests

End-to-end acceptance tests driven by [Playwright](https://playwright.dev/),
running against a Plone **acceptance** backend (with `RobotRemote` enabled, so
the backend can be reset between tests) and a running Aurora frontend.

They live in `tests/` and are configured through
`../playwright.config.ts`.

## Layout

- `tests/reset-fixture.ts` — `setup`/`teardown` helpers that call `RobotRemote`
  to reset the backend ZODB to the `VOLTO_ROBOT_TESTING` baseline.
- `tests/test.ts` — the extended `test`/`expect`. Provides an auto `resetBackend`
  fixture that tears down and sets up the backend around every test.
- `tests/login.ts` — `login(page)`, authenticates via `@login` and sets the
  signed `auth_seven` cookie of Plone Aurora. The cookie is signed with
  `COOKIE_SECRET`, which must match the app's secret (`default` when unset).
- `tests/content.ts` — `createContent(...)`, creates content through the REST
  API (equivalent to `cy.createContent`).
- `tests/accessibility.ts` — `expectNoAccessibilityViolations(page, ...)`, an
  axe-core based accessibility assertion.
- `tests/*.test.ts` — the tests themselves.

## Configuration

The helpers read the following environment variables (with sensible defaults for
the acceptance backend):

- `BACKEND_HOST` (default `127.0.0.1`)
- `SITE_ID` (default `plone`)
- `API_PATH` (default `http://${BACKEND_HOST}:55001/${SITE_ID}`)
- `FRONTEND_URL` (default `http://localhost:3100`)

## Running locally

Run these from the `aurora` folder.
The first time, install the browser used by Playwright:

```bash
make install-acceptance
```

Then, each in its own terminal session, start the acceptance backend, the
Aurora frontend on port 3100, and the tests in the Playwright UI:

```bash
make acceptance-backend-start
make acceptance-frontend-dev-start
make acceptance-test
```

To run the tests headless instead, use `make ci-acceptance-test`.
