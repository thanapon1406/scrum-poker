# Risk Register

> ISO/IEC 29110 PM — Planning & Control work product. Reviewed at every status report;
> add new risks with the next ID; close risks with an outcome note.

| ID | Risk | Prob. | Impact | Score | Response strategy | Trigger / early warning | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-01 | Supabase free-tier outage or rate limiting breaks realtime sessions | M | H | H | Mitigate: graceful degradation (app remains usable via own actions/reloads); keep-alive cron (FR-21) detects degradation; E2E suite runs without the real service so CI is never blocked | Realtime unreachable in production health report | Student | Open |
| R-02 | Single-developer schedule slip (illness, coursework) | M | M | M | Mitigate: weekly status reports surface slippage early; milestones carry ±1-week tolerance; scope guarded by change requests | Two consecutive weekly reports showing planned-but-unfinished tasks | Student | Open |
| R-03 | Scope creep (extra features before defense) | M | M | M | Avoid: all scope changes go through CR-### review with advisor | Feature requests not traceable to an SRS requirement | Student | Open |
| R-04 | Realtime behaviour differs between mock (E2E) and production | L | M | L | Mitigate: unit tests pin the subscription contract (TC-PLAN040–041); production health report monitors realtime reachability | Manual smoke test after deployment shows stale UI | Student | Open |
| R-05 | Anonymous (RLS public read/write) data model allows room data tampering | M | M | M | Mitigate + accept: documented scope decision (no auth per SRS NFR-04); codes are unambiguous 8-char; stale-room cleanup limits exposure; future work item | — | Student | Open (future work) |
| R-06 | Browser API variability (clipboard, print) across browsers | M | L | M | Mitigate: feature failures degrade to alerts with guidance; unit tests cover failure paths (TC-PLAN030, 116, 122) | User report on browser X | Student | Open |
| R-07 | Test suite flakiness erodes trust in gates | L | M | L | Mitigate: Page Object Model with strict-mode-safe locators; deterministic in-memory PostgREST mock; deterministic timers via faked clock | A test passes/fails without code change | Student | Monitored |

**Scoring:** Probability (L/M/H) × Impact (L/M/H). Review cadence: weekly (status report §Issues & risks).
