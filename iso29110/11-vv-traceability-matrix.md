# V&V Traceability Matrix

| | |
| --- | --- |
| **Document** | ISO/IEC 29110 Basic profile — SI Verification & Validation record |
| **Version / Date** | 1.1 — 2026-12-08 |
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
| — | FR-21 is intentionally unused (numbering collision resolved by CR-007) | — | — |
| FR-22 | Approval-mode switch (at creation or in session), persisted with the room | 3, 4.2–4.4, 5.7 | 196, 202–205, 208, 209–212 |
| FR-23 | Pending row created; host exempt; host notified via room channel | 3, 4.2, 4.4, 5.7 | 190, 191, 201, 206, 213, 214, 219, 220 |
| FR-24 | Unapproved participant receives no room data and cannot vote | 4.4, 5.7 | 190, 191, 199 |
| FR-25 | Approve / reject / request again / withdraw; name stays reserved on reject | 3, 4.2, 5.7 | 192–194, 198, 200, 206, 207, 215–218 |
| FR-26 | Database-level concealment of unrevealed scores (**open** — D-01, PR-009) | 2, 5.2 | 049–052 (UI scope only); technical test T3 pending |
| FR-27 | Privileged commands refused with unchanged state (outcome, not status code) | 4.3, 4.4, 5.7 | 097, 099, 119, 120, 146, 195 |

## 2. Non-functional requirements → verification

| Req | Requirement (short) | Verification |
| --- | --- | --- |
| NFR-01 | No sign-up; ≤ 2 steps to join; responsive | E2E journeys 168–182 (join flows); manual responsive check |
| NFR-02 | Realtime propagation ≤ 1 s; UI < 100 ms | Manual verification in production; realtime contract pinned by 040–041 |
| NFR-03 | Graceful error states | 038, 045, 078, 116, 122, 126, 138, 140, 144–145, 159–163 |
| NFR-04 | Secrecy 0 %, unauthorized commands refused 100 % with unchanged state | Automated: 049–052, 097, 099, 119, 120, 146, 195, 213–218. Technical tests T3/T4/T5 are manual/scripted and **not yet executed**; the database-policy half is open (D-01, PR-009) |
| NFR-05 | Strict TS, ESLint, layering, ≥ 90 % lib coverage | `tsc --noEmit`, ESLint, Jest coverage (lib = 100 %) |
| NFR-06 | Evergreen browsers, mobile + desktop | Playwright chromium suite; manual mobile check |
| NFR-07 | Full traceability; E2E without external services | This matrix; PostgREST-conformant mock (`test/e2e/fixtures/`) |
| NFR-08 | Stale room cleanup | `cleanup_old_rooms` DB function (schema review); out of app-test scope |
| NFR-09 | Satisfaction ≥ 4.00 mean **and** ≤ 1.00 S.D. per aspect | Questionnaire + descriptive statistics (proposal §8.3); outside the repository — no automated case by design |
| NFR-10 | Perceived independence ≥ 4.00 / S.D. ≤ 1.00, with IOC and Cronbach's α | Instrument review + pilot statistics; **instruments not yet finalized** (open question Q4) |
| NFR-11 | SUS ≥ 80 | Standard SUS scoring from the UAT session |
| NFR-12 | Request-to-approval latency reported separately from time-to-join | Measured in technical test T6; automated coverage 190–192, 219 |
| NFR-13 | No personal data stored; 30-day deletion; withdrawal honoured | Schema inspection (no PII columns), participant row deletion on withdrawal (218), IRB documentation |

## 3. Coverage statement

All 26 functional requirements in use (FR-01 – FR-20 plus FR-22 – FR-27; FR-21 unused by
CR-007) and all 13 non-functional requirements are traced. **219 test cases registered**
(204 unit + 15 E2E, one reserved-but-unused ID at TC-PLAN189); 100 % passing at the
2026-12-08 re-run — Jest 216/216 runs across 19 suites, Playwright 15/15 (document 09 §3).

Residual verification that is **not** automated, and must be stated as such rather than
implied as complete:

| Item | Why | How it closes |
| --- | --- | --- |
| FR-26 / NFR-04 database-level secrecy | Policies are permissive (D-01, PR-009) | Tighten policies or restate everywhere; then run T3 |
| FR-17 / NFR-04 room-scoped vote events | Votes subscription lacks the room filter (D-02, PR-006) | One-line fix + re-pin TC-PLAN040–041, then T3 |
| NFR-02 production latency | The E2E mock closes websockets (PR-005) | Manual measurement in production |
| NFR-08 stale-room cleanup | Database-side function | Schema review + health endpoint report |
| NFR-09 – NFR-13 | Human instruments and statistics | Ethics-approved questionnaire + UAT analysis |
| Approval mode end-to-end | E2E suite does not exercise it yet | Add a two-context Playwright journey (open question Q6) |
