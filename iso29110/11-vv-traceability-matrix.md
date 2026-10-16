# V&V Traceability Matrix

| | |
| --- | --- |
| **Document** | ISO/IEC 29110 Basic profile — SI Verification & Validation record |
| **Version / Date** | 1.0 — 2026-10-06 |
| **Rule** | Every `FR-###`/`NFR-###` (document 07) traces to design sections (document 08) and automated test cases (`TC-PLAN###`, document 09). IDs are permanent; extend, never renumber. |

## 1. Functional requirements → design → tests

| Req | Requirement (short) | SDD § | Test cases |
| --- | --- | --- | --- |
| FR-01 | Room creation + unambiguous 8-char invite code | 4.1, 4.4, 5.1 | 002–005, 037, 039, 132, 136, 168, 172 |
| FR-02 | Join by code (uppercase normalization) / link; not-found state | 4.4 | 039, 133–135, 139–140, 169–171, 173 |
| FR-03 | Display name 2–50, unique per room | 4.2, 5.1 | 055, 057, 077, 141, 144, 176 |
| FR-04 | First joiner becomes host | 5.1 | 142, 174, 182 |
| FR-05 | Session persistence via localStorage; stale cleared | D2, 4.4 | 076, 147–148, 175 |
| FR-06 | Observer mode (view-only, no DB record) | 4.4, D2 | 084, 146, 177 |
| FR-07 | Topic CRUD, single active, timer fields, delete confirm, host-only | 4.3, 5.5 | 042–048, 088–099 |
| FR-08 | 14-card deck with estimates and colours | 4.1, 4.3 | 001, 035–036, 059–062 |
| FR-09 | Vote cast/change; voted status; disabled after reveal/observer | 4.2, 5.2 | 049–052, 063–066, 075, 149–150, 179, 182 |
| FR-10 | Reveal: mode result, tie "X or Y", duration, completion timestamp | 4.1, 5.3 | 006–017, 067–070, 106–107, 151 |
| FR-11 | Reset votes: delete, clear state, restart timer | 5.2–5.3 | 052, 068, 070, 152 |
| FR-12 | Countdown display; overtime flagged once, persisted | 4.1, 4.4, 5.4 | 019–024, 092–093, 100–104, 110, 155–156, 180 |
| FR-13 | Results panel: result, distribution, individual votes, time, overtime | 4.3 | 105–112, 127 |
| FR-14 | Host notes (CRUD-lite, whitespace→empty, read-only others) | 4.3 | 113–120 |
| FR-15 | Copy results as PNG (exclude button, feedback) | 4.1, 4.3 | 029–030, 121–122 |
| FR-16 | Session summary: revealed topics, copy text, print | 4.3 | 043, 123–131, 157 |
| FR-17 | Realtime sync of participants/topics/votes | 4.2, 5.6 | 032, 040–041 |
| FR-18 | Rename self (≥ 2 chars), persists | 4.2, 4.3 | 058, 074, 076–080 |
| FR-19 | Leave room → clear session → home | 4.3, 4.4 | 087, 158, 181 |
| FR-20 | Protected health endpoint (timing-safe bearer, report) | 4.4 | 159–167 |

## 2. Non-functional requirements → verification

| Req | Requirement (short) | Verification |
| --- | --- | --- |
| NFR-01 | No sign-up; ≤ 2 steps to join; responsive | E2E journeys 168–182 (join flows); manual responsive check |
| NFR-02 | Realtime propagation ≤ 1 s; UI < 100 ms | Manual verification in production; realtime contract pinned by 040–041 |
| NFR-03 | Graceful error states | 038, 045, 078, 116, 122, 126, 138, 140, 144–145, 159–163 |
| NFR-04 | RLS on all tables; session identity; timing-safe endpoint | 159–167 (endpoint); RLS verified in Supabase configuration review |
| NFR-05 | Strict TS, ESLint, layering, ≥ 90 % lib coverage | `tsc --noEmit`, ESLint, Jest coverage (lib = 100 %) |
| NFR-06 | Evergreen browsers, mobile + desktop | Playwright chromium suite; manual mobile check |
| NFR-07 | Full traceability; E2E without external services | This matrix; PostgREST-conformant mock (`test/e2e/fixtures/`) |
| NFR-08 | Stale room cleanup | `cleanup_old_rooms` DB function (schema review); out of app-test scope |

## 3. Coverage statement

All 20 functional requirements and all 8 non-functional requirements are traced.
182 test cases registered (167 unit + 15 E2E); 100 % passing at baseline 2026-10-06
(document 09 §3). No requirement is without at least one automated test case except
NFR-08 (database-side function, verified by schema review) and the production-latency
portion of NFR-02 (manual verification) — both noted as residual manual verification.
