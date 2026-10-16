# Test Suite

Unit tests run on **Jest** (+ React Testing Library), end-to-end tests on **Playwright**.

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Run all unit tests once |
| `npm run test:watch` | Run unit tests in watch mode |
| `npm run test:coverage` | Unit tests with a coverage report |
| `npm run test:e2e` | Run E2E tests (boots `next dev` on port 3111 automatically) |
| `npm run test:e2e:headed` | Run E2E tests in a visible browser |
| `npm run test:e2e:ui` | Run E2E tests in the Playwright UI mode |

First time only: `npx playwright install chromium`.

## Structure

```
jest.config.js              # Jest config on top of next/jest (SWC transform, '@/' alias)
jest.setup.ts               # jest-dom matchers + dummy Supabase env vars
playwright.config.ts        # Playwright config (dev server on :3111, chromium)
lib/__mocks__/supabase.ts   # Jest manual mock for the supabase client (singleton)
test/
  TEST-DOCUMENT.md          # ISO/IEC 29110-aligned software test document
  TEST-CASES.md             # generated registry of all TC-PLAN### test cases
  scripts/
    generate-test-cases.mjs # regenerates TEST-CASES.md (run after adding tests)
  helpers/                  # Shared unit-test utilities (reusable, no duplication)
    factories.ts            # Domain factories: aRoom(), aHost(), aTopic(), aVote(), ...
    supabase-mock.ts        # Fluent supabase query-builder mock (chainable + thenable)
    stubs.ts                # Browser API stubs: clipboard, alert, confirm, window.open
  mocks/
    nanoid.js               # CJS shim for the ESM-only nanoid package (see below)
  unit/                     # Jest tests, mirroring the source tree
    lib/                    # utils, supabase client
    services/               # rooms / topics / votes / participants
    components/             # one file per component
    app/                    # home page, room page, cron API route (node env)
  e2e/                      # Playwright specs (Page Object Model)
    pages/                  # POM: locators + user flows, no assertions logic here
      home.page.ts          # home page object
      room.page.ts          # join screen / not-found / main room page object
      session-summary.page.ts
    fixtures/
      supabase-rest-mock.ts  # In-memory PostgREST server (tables, filters, embeds)
      test.ts               # `test` fixture wiring mockDB + page objects per test
    *.spec.ts               # home, room, planning-session (+ multi-user scenario)
```

## Test case IDs

Every `it` / `test` title is prefixed with a stable identifier: `TC-PLAN###: <description>`
(`TC-PLAN001` … `TC-PLAN182` today). IDs are unique and permanent — when adding tests for a
new feature, take the **next free ID** printed at the top of [`TEST-CASES.md`](./TEST-CASES.md)
and re-run `node test/scripts/generate-test-cases.mjs` to refresh the registry. The
`.agents/skills/add-feature-tests` skill automates this whole workflow.

## Conventions

- **Factories over fixtures.** Every test builds only the data it needs via
  `aRoom({ is_active: false })`-style factories; there is no shared mutable fixture data.
- **One supabase mock, asserted at the query level.** Services are thin wrappers over the
  supabase query builder, so their tests configure per-table results
  (`supabaseMock.configure({ rooms: { data, error } })`) and assert on builder calls
  (`builder.eq).toHaveBeenCalledWith('invite_code', 'ABC123')`). Call `supabaseMock.reset()`
  in `beforeEach` for isolation.
- **Components mock the service module**, not supabase (`jest.mock('@/services/…')`),
  keeping UI tests focused on rendered behaviour.
- **The page-level test** (`room-page.test.tsx`) mocks all four service modules and uses an
  `arrangeRoomPage()` helper so each test spells out only what differs from the defaults.
- **E2E follows the Page Object Model.** Locators and user flows live in
  `test/e2e/pages/*.page.ts`; specs only arrange (seed `mockDB`), act (call page-object
  methods) and assert. Multi-context journeys construct page objects manually.

## E2E without a database

`SupabaseRestMock` intercepts `**/rest/v1/**` in every browser context and serves requests
from in-memory tables: filters (`column=eq.value`), ordering, limits, row counting,
DB-like insert defaults and PostgREST embeds (`votes(...)`, `participant:participants(...)`),
including the `application/vnd.pgrst.object+json` Accept header that `.single()` /
`.maybeSingle()` rely on (406 + `PGRST116` for missing rows, exactly like the real API).
Realtime websockets are closed; flows are refreshed through reloads and own actions, which
the specs account for. Two browser contexts can share one mock instance, which is how the
two-participant scenario in `planning-session.spec.ts` works.

The Playwright web server injects dummy `NEXT_PUBLIC_SUPABASE_*` env vars, so no real
Supabase project (or `.env.local`) is needed and nothing touches a live database.

## Gotchas baked into the config

- **`nanoid` v5 is ESM-only** and `next/jest` refuses to transform anything under
  `node_modules`, so `jest.config.js` maps `nanoid` to `test/mocks/nanoid.js` — a tiny
  CJS shim with the same behaviour.
- **`next/jest` doesn't register tsconfig `paths` at runtime**, which breaks
  `jest.mock('@/…')`; the config adds the `^@/(.*)$` moduleNameMapper itself.
- **user-event replaces `navigator.clipboard`** with its own stub during clicks, so tests
  that assert on clipboard writes use `fireEvent` + the `stubClipboard()` helper instead.
