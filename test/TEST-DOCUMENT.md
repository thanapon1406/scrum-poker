# Software Test Document — Planning Poker Online

| | |
| --- | --- |
| **Project / Product** | Planning Poker Online (scrum-poker) |
| **Document type** | Software Test Specification + Test Report baseline |
| **Standard alignment** | ISO/IEC 29110 Basic profile — Software Implementation (SI) process; document content structured after ISO/IEC/IEEE 29119-3 test documentation templates |
| **Version** | 1.0 |
| **Date** | 2026-10-05 |
| **Status** | Approved baseline (all gates green) |

---

## 1. Introduction

This document defines the testing approach for **Planning Poker Online**, a Next.js
realtime estimation application backed by Supabase. It is written for a **Very Small
Entity (VSE)** per ISO/IEC 29110: the same people develop and test, and the test
documentation is kept to the minimum set that still gives traceability from a requirement
or feature to its verified test cases and to an execution report.

Per the 29110 Basic profile Software Implementation process, verification & validation
tasks are performed as part of construction: every feature deliverable ships together with
automated test cases registered in this document's case inventory.

## 2. Scope

### 2.1 Test items

| Item | Description |
| --- | --- |
| `lib/utils.ts` | Invite-code generation, vote statistics (mode/tie), formatting helpers |
| `lib/supabase.ts` | Supabase client bootstrap (env validation, realtime throttling) |
| `services/*.service.ts` | Data access layer for rooms, participants, topics, votes, realtime subscription |
| `components/*.tsx` | VotingCard, ParticipantList, RoomHeader, TopicManager, VotingCard results, HostControls, ResultsPanel, SessionSummary |
| `app/page.tsx` | Home page (create / join room) |
| `app/room/[inviteCode]/page.tsx` | Room orchestration: joining, observer mode, voting, host controls, timers, overtime |
| `app/api/cron/keep-alive/route.ts` | Cron health-check endpoint (authorization + health report) |

### 2.2 Features to be tested

- Room creation and invite-code normalization (uppercase, unambiguous alphabet)
- Join flows: first participant becomes host, late joiner, duplicate name rejection, observer mode, session restore via localStorage
- Voting: insert vs. update of the current participant's vote, voted-state visibility
- Host flow: topic CRUD, topic activation, reveal votes with computed result (mode, tie), reset votes, host notes, session summary, countdown timer, overtime flagging
- Persistence semantics against the PostgREST query contract (filters, ordering, embeds, single-row semantics)
- Cron endpoint authorization (timing-safe bearer compare) and health reporting

### 2.3 Features not to be tested (with rationale)

| Feature | Rationale |
| --- | --- |
| Real Supabase / database behaviour | Cloud service under external SLA; query contract is covered via a PostgREST-conformant mock and unit-level query assertions |
| Realtime websocket payload handling | Requires a live Realtime server; excluded from E2E scope, subscription registration is unit-tested |
| Browser-native print dialog | Cannot be asserted headlessly; print HTML generation is unit-tested, printing itself is out of scope |
| Visual / cross-browser styling | No design-review automation in this VSE profile; single chromium project configured |

## 3. References

1. ISO/IEC 29110-5-1-2 — Software Implementation (Basic profile) technical specification
2. ISO/IEC/IEEE 29119-3 — Software testing — Test documentation (template content)
3. `test/README.md` — suite structure, conventions, commands
4. `test/TEST-CASES.md` — generated test-case inventory (source of truth for IDs)
5. `test/UNIT-TEST-DESIGN.md` — unit-test design for the room invite-code feature (V&V assignment 2.1)
6. `test/CODE-COMPARISON.md` — original vs. post-V&V code comparison (V&V assignment 2.2)
7. Next.js 14, Jest 29, Playwright 1.63 documentation

## 4. Test Approach

### 4.1 Levels

| Level | Tooling | Target | Identifier range |
| --- | --- | --- | --- |
| Component / Unit | Jest 29 + React Testing Library 14 (jsdom) | Pure functions, service query contracts, component behaviour, page orchestration, API route | TC-PLAN001 – TC-PLAN167, TC-PLAN183 – TC-PLAN188, TC-PLAN190 – TC-PLAN220 |
| System / End-to-End | Playwright 1.63 (chromium, dev server on :3111) | User journeys over the real built app with an in-memory PostgREST mock | TC-PLAN168 – TC-PLAN182 |

### 4.2 Techniques

- **Equivalence partitioning & boundary values** — vote card values (0, 1/2, 3.5, 10.5, 21, 40, `?`, `☕`), duration formatting boundaries, timer expiry
- **Decision coverage** — host/non-host and participant/observer branches, reveal/reset guards, join error paths
- **State transition** — room lifecycle (loading → found/not-found → join → room → leave), topic lifecycle (created → active → revealed → reset → overtime)
- **Negative testing** — invalid timer values, duplicate names, missing environment variables, unauthorized cron requests
- **Test doubles** — the room invite-code feature suite (`TC-PLAN183` – `TC-PLAN188`, see `test/UNIT-TEST-DESIGN.md`) demonstrates one case each of the classic double types: **stub** (canned code generator), **spy** (observes `console.error`), **mock** (mocked `rooms.service` + call expectations), plus happy path, failure path and **Faker**-generated data

### 4.3 Test data management

- Unit tests build data through **domain factories** (`test/helpers/factories.ts`: `aRoom()`, `aHost()`, `aTopic()`, `aVote()`); no shared mutable fixtures.
- Supabase access is replaced by a **fluent query-builder mock** (`test/helpers/supabase-mock.ts`), reset per test.
- E2E uses an **in-memory PostgREST mock** (`test/e2e/fixtures/supabase-rest-mock.ts`) implementing filters, ordering, limits, counting, embeds and single-row semantics, so no external database is required and every run is deterministic and isolated.

### 4.4 Test environment

| | Unit | E2E |
| --- | --- | --- |
| Runtime | Node ≥ 18, jsdom | Node, Chromium (Playwright-managed) |
| App under test | Modules in isolation | `next dev` on port 3111 with dummy `NEXT_PUBLIC_SUPABASE_*` env vars |
| External services | None (all mocked) | None (REST intercepted, realtime websockets closed) |

## 5. Test Management

### 5.1 Entry criteria

Code compiles (`npm run type-check`) and lints clean; the feature branch contains at least one registered test case per new behaviour.

### 5.2 Exit / pass-fail criteria

- 100% of registered test cases pass: `npm test` → all suites green
- E2E suite green: `npm run test:e2e` → 15/15
- No new ESLint errors or type errors

### 5.3 Suspension & resumption

Testing is suspended when the app cannot boot in the test environment (e.g. broken
dependency, port conflict on 3111). Resumption requires the environment check to pass
(`npm run dev` boots) before re-running the suite.

### 5.4 Defect management

A failing automated test is a defect record. Reproduction evidence for E2E failures is
captured automatically (trace + error-context snapshot under `test-results/`). Defects are
fixed on the branch and the full suite re-executed before merge.

## 6. Test Deliverables

| Deliverable | Location |
| --- | --- |
| Test case specification (inventory) | `test/TEST-CASES.md` (generated) |
| Unit-test design (feature: room invite code) | `test/UNIT-TEST-DESIGN.md` |
| Original vs. post-V&V code comparison | `test/CODE-COMPARISON.md` |
| Test scripts | `test/unit/**`, `test/e2e/**` |
| Test results (per run) | Jest/Playwright console summaries; Playwright HTML report & traces |
| Test summary report baseline | §9 of this document |

## 7. Roles & Responsibilities (VSE)

| Role | Assigned to | Responsibility |
| --- | --- | --- |
| Developer / Tester | Project developer | Implement feature + test cases, keep registry updated, run suite |
| Product Owner | Project owner | Accepts features against §2.2 scope, reviews summary report |

## 8. Risks & Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Flaky E2E (async UI, realtime absence) | False failures | Strict-mode-safe locators via Page Object Model; state refreshed through reloads; retries in CI only |
| ESM-only dependency (`nanoid`) breaks Jest | Suite cannot boot | CJS shim mapped in `jest.config.js` |
| user-event intercepts clipboard | Clipboard assertions fail silently | `fireEvent` + explicit clipboard stub for copy flows |
| Mock drift vs. real Supabase | E2E passes but prod breaks | Mock mirrors PostgREST semantics (Accept headers, PGRST116, embeds); service tests pin query shapes |

## 9. Test Summary Report (baseline 2026-10-05)

| Level | Executed | Passed | Failed | Result |
| --- | --- | --- | --- | --- |
| Component / Unit | 188 cases (185 test runs incl. data-driven) | 188 | 0 | PASS |
| System / E2E | 15 cases | 15 | 0 | PASS |
| Static checks | type-check, ESLint | — | — | PASS |

Coverage (Jest `--coverage`): **90.6 % statements, 88.1 % branches, 91.4 % functions, 93.1 % lines**
(`lib` 100 %, `services` 98.5 %, `components` 92.7 %, `app` 82.4 %).

## 9.1 Re-run after the host-approval feature (2026-12-08)

| Level | Executed | Passed | Failed | Result |
| --- | --- | --- | --- | --- |
| Component / Unit | 19 suites / 216 runs (204 registered unit IDs, incl. data-driven repeats) | 216 | 0 | PASS |
| System / E2E | 15 cases (TC-PLAN168 – 182) | 15 | 0 | PASS |
| Static checks | `tsc --noEmit` (no new errors; pre-existing e2e typing gaps only), ESLint | — | — | PASS |

Coverage (Jest `--coverage`): **89.17 % statements, 85.39 % branches, 91.19 % functions,
91.73 % lines** (`lib` 100 %, `services` 97.77 %, `components` 92.85 %, `app` 83.33 %).
Overall statements fell 1.4 points because the new room-page branches (waiting / rejected /
cancel / toggle rollback) are covered at unit level only, and the E2E mock does not exercise
approval mode yet. `lib` still satisfies the NFR-05 gate of ≥ 90 %.

Registry note: the generator reports a **gap at TC-PLAN189** (an identifier reserved during the
2026-10 baseline that has no test behind it). It is left unused rather than back-filled, per the
append-only rule; next free ID is **TC-PLAN221**.

## 10. Traceability

Every automated test carries a stable `TC-PLAN###` identifier in its title, registered in
`test/TEST-CASES.md`. New features must extend the registry with the next free number so
that requirement → test-case → execution-result traceability is preserved end to end.
