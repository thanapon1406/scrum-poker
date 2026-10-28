# Software Test Document

| | |
| --- | --- |
| **Project** | Clear Vote Application |
| **Document** | ISO/IEC 29110 Basic profile — SI Test & Integration work product |
| **Version / Date** | 1.0 — 2026-10-06 |

## 1. Authoritative documents

The complete test documentation lives with the code it verifies (single source of truth):

- **Test specification, strategy & report baseline** — [`test/TEST-DOCUMENT.md`](../test/TEST-DOCUMENT.md)
  (scope, levels, techniques, environment, pass/fail criteria, defect handling, coverage)
- **Test case registry** — [`test/TEST-CASES.md`](../test/TEST-CASES.md)
  (182 cases, `TC-PLAN001`–`TC-PLAN182`, generated from the suite)
- **Test scripts** — `test/unit/**` (Jest 29 + React Testing Library) and
  `test/e2e/**` (Playwright 1.63, Page Object Model, in-memory PostgREST mock)
- **Defect records** — document 12 (Problem Report log)

## 2. Summary of the test approach

| Level | Tooling | Scope | Cases |
| --- | --- | --- | --- |
| Component / Unit | Jest 29, jsdom, React Testing Library | lib, services, components, pages, API route | TC-PLAN001 – TC-PLAN167 |
| System / E2E | Playwright 1.63 (chromium) | User journeys over the real app, no external services | TC-PLAN168 – TC-PLAN182 |

Techniques: equivalence partitioning (card values, durations), boundary values (timer
expiry, name length), decision coverage (roles, guards, error paths), state transition
(room/topic lifecycle). Data is built through domain factories; supabase is replaced by
a query-builder mock (unit) and an in-memory PostgREST server (E2E).

## 3. Latest execution results (baseline 2026-10-06)

| Gate | Result |
| --- | --- |
| `npm test` | 17/17 suites, 179/179 runs PASS |
| `npm run test:e2e` | 15/15 PASS (stable across repeat runs) |
| Statement coverage | 90.6 % (lib 100 %, services 98.5 %, components 92.7 %, app 82.4 %) |
| `tsc --noEmit` / ESLint | clean |

## 4. Requirement traceability

FR/NFR ↔ design ↔ test cases: document 11 (V&V Traceability Matrix).
