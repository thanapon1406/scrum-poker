---
name: add-feature-tests
description: Write and register tests for new or changed features in this scrum-poker (Planning Poker Online) repository. Use whenever the user asks to test a feature, add unit tests, add E2E tests, create test cases with TC-PLAN IDs, update the test registry or test document, or improve coverage — even if they just say "add tests for X" or "test the new feature".
---

# Adding tests for a feature in scrum-poker

Follow this workflow end to end. Read `test/README.md` for background and
`references/patterns.md` for copy-paste skeletons when you write the files.

## 1. Read the feature first

- Locate the touched code: `lib/` (pure helpers), `services/` (Supabase data access),
  `components/` (UI), `app/` (pages + API routes).
- List every exported behaviour and every user-visible flow. Each one gets a test case —
  do not skip error paths, permission guards (host vs participant vs observer), or
  boundary values (vote card values, timer expiry).

## 2. Unit tests (Jest + React Testing Library)

- Mirror the source path: a new `lib/pricing.ts` → `test/unit/lib/pricing.test.ts`;
  a new component → `test/unit/components/MyThing.test.tsx`.
- Reuse the shared helpers — never hand-roll mocks that already exist:
  - `test/helpers/factories.ts` — `aRoom()`, `aHost()`, `aParticipant()`, `aTopic()`,
    `aVote()`, `aVoteWithParticipant()` with partial overrides.
  - `test/helpers/supabase-mock.ts` + `jest.mock('@/lib/supabase')` — configure per-table
    results, assert on builder calls. Call `supabaseMock.reset()` in `beforeEach`.
  - `test/helpers/stubs.ts` — clipboard, alert, confirm, window.open.
- Components mock the **service module**, not supabase:
  `jest.mock('@/services/<x>.service')` + `jest.mocked(fn).mockResolvedValue(...)`.
- Give every `it(` a TC-PLAN id (step 4).

## 3. E2E tests (Playwright)

- Put locators and user flows in the **Page Object**, not in the spec:
  extend `test/e2e/pages/room.page.ts` (or create a new page file) with readonly locator
  fields and async action methods, then write the spec using them.
- Bind the mock through the fixtures: `import { test, expect } from './fixtures/test'`
  gives `mockDB` (in-memory PostgREST), `homePage`, `roomPage`. Seed with
  `mockDB.seedRoom/seedParticipant/seedTopic/seedVote`.
- Multiple browser contexts can share one `SupabaseRestMock` for multi-user journeys —
  see `planning-session.spec.ts`.
- Realtime is disabled in E2E: refresh UI state with `page.reload()` or the user's own
  actions, never assume cross-client updates.

## 4. Test case IDs (TC-PLAN###)

- Format: `TC-PLAN<3 digits>` — e.g. `it('TC-PLAN183: rejects an expired invite code', ...)`.
- IDs are **unique and permanent**. Take the next free number from the top of
  `test/TEST-CASES.md` (its "next free ID" line is authoritative). Never renumber or reuse
  existing IDs, even when a test is deleted.
- One ID per `it`/`test` declaration (a data-driven `it.each` table gets one ID).
- After writing tests, run the registry generator (see step 5) so the registry stays
  consistent — do not edit `TEST-CASES.md` by hand.

## 5. Regenerate registry & document

```bash
node test/scripts/generate-test-cases.mjs
```

This rewrites `test/TEST-CASES.md`. If a new permanent section is warranted in
`test/TEST-DOCUMENT.md` (e.g. a new test level or environment change), update it manually;
routine test cases do not change the document.

## 6. Run the gates

```bash
npm test            # all unit suites must pass
npm run type-check  # must be clean
npm run test:e2e    # all specs must pass (boots dev server on :3111)
npm run lint        # no new errors
```

Definition of done: all gates green, every new test has a TC-PLAN id, registry regenerated.

## Known pitfalls (read before writing)

- **nanoid is mapped to a CJS shim** (`test/mocks/nanoid.js`) because Jest cannot parse the
  ESM package under next/jest. Do not import nanoid directly in tests expecting real values.
- **user-event replaces `navigator.clipboard`** during clicks. For clipboard assertions use
  `fireEvent.click` + `stubClipboard()`.
- **Playwright strict mode**: text like the host badge or a topic title can render in more
  than one place. Use `.first()` or scope via a locator from the Page Object.
- **Native form validation** blocks submit clicks for invalid input (e.g. timer `min={1}`).
  To test the app-side guard, use `fireEvent.submit(form)`.
- **Timer tests**: fake timers + `jest.spyOn(Date, 'now')` with a mutable value; restore in
  `afterEach`.
