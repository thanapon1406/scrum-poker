# Project Plan (PP)

| | |
| --- | --- |
| **Project** | Clear Vote Application — real-time agile estimation web application |
| **Document** | ISO/IEC 29110 Basic profile — PM Planning work product |
| **Version / Date** | 1.0 — 2026-10-06 |
| **Prepared by** | [STUDENT NAME] |
| **Approved by** | [ADVISOR NAME] |

## 1. Project overview

Build and deliver the Clear Vote Application application defined in the SOW (document 01)
and specified in the SRS (document 07), executing the ISO/IEC 29110 Basic profile PM and
SI processes. The development approach is iterative: each iteration delivers testable
functionality registered in the test-case registry (`test/TEST-CASES.md`).

## 2. Work Breakdown Structure (WBS)

```
1. Project Management (PM)
   1.1 Initiation — Statement of Work (01)
   1.2 Planning — this plan, WBS, schedule, risk register (06)
   1.3 Execution & control — status reports (03), meeting minutes (04),
       change requests (05), problem reports (12)
   1.4 Closure — Project Closure Report (13)
2. Software Implementation (SI)
   2.1 Requirements analysis — SRS (07)
   2.2 Design — SDD (08)
   2.3 Construction
       2.3.1 Data layer (Supabase schema, services)
       2.3.2 Room lifecycle (create / join / roles / persistence)
       2.3.3 Voting & results (deck, reveal, reset, distribution)
       2.3.4 Timer & overtime
       2.3.5 Host notes, copy-as-image, session summary
       2.3.6 Realtime synchronization
       2.3.7 Operations (cron keep-alive endpoint, deployment)
   2.4 Test & integration
       2.4.1 Unit tests (Jest + React Testing Library)
       2.4.2 E2E tests (Playwright, in-memory PostgREST mock)
       2.4.3 Traceability matrix (11) and problem reports (12)
   2.5 Delivery — user document (10), deployment on Vercel
```

Status note: construction and test activities 2.3.x–2.4.x have an implemented baseline
(182 automated test cases registered; see document 09 §3).

## 3. Schedule

Adjust the dates to the faculty calendar; the week offsets are relative to journey start.

| ID | Milestone / phase | Planned | Deliverable evidence |
| --- | --- | --- | --- |
| M1 | Journey kickoff, SOW + Project Plan approved | W1 (Oct 2026) | Documents 01, 02 |
| M2 | SRS baselined | W2 | Document 07 |
| M3 | Design baselined | W3 | Document 08 |
| M4 | Core sessions feature complete (room, join, vote, reveal) | W4–W6 | Feature + unit tests |
| M5 | Host tooling complete (topics, timer, notes, summary) | W7–W8 | Feature + unit tests |
| M6 | Test & integration complete (E2E suite, traceability) | W9–W10 | Document 09, 11, 12 |
| M7 | User document + production deployment | W11 | Document 10, live URL |
| M8 | Documentation review with advisor | W12 | This suite, revised |
| M9 | Final report submission | per faculty | Thesis document |
| M10 | Final defense | per faculty | Committee approval |

## 4. Effort estimate

Single-person VSE; estimate by activity (adjust after advisor review):

| Activity group | Estimate |
| --- | --- |
| PM (records, reporting, meetings) | 10 % |
| Requirements & design | 15 % |
| Construction (data, UI, realtime) | 40 % |
| Test & integration (automation, traceability) | 25 % |
| Documentation & delivery | 10 % |

## 5. Resources

| Resource | Purpose |
| --- | --- |
| Development machine (macOS) | Implementation and test execution |
| GitHub repository | Configuration management (branching: `main` protected, feature branches) |
| Supabase free tier | PostgreSQL, Realtime, RLS |
| Vercel free tier | Build, hosting, cron |
| Jest 29 / React Testing Library / Playwright 1.63 | Test tooling |

## 6. Configuration management (lightweight, per Basic profile)

- **Baselines**: git tags on advisor-reviewed milestones (e.g., `baseline/srs-1.0`).
- **Versioning**: semantic versioning of the product; document version tables in headers.
- **Change control**: changes affecting scope/requirements go through document 05
  (Change Request) and are reflected in SRS/SDD revisions.
- **Repository rules**: `main` is protected; work happens on feature branches merged via PR.

## 7. Measurement

| Measure | Target | Source |
| --- | --- | --- |
| Passing test cases | 100 % of registered | `npm test`, `npm run test:e2e` |
| Statement coverage | ≥ 90 % | Jest coverage |
| Static checks | 0 errors | `tsc --noEmit`, ESLint |
| Schedule variance | ± 1 week per milestone | Status reports (03) |
| Open problems | 0 high-severity at closure | Problem report log (12) |

## 8. Reviews

| Review | When | Reviewer | Output |
| --- | --- | --- | --- |
| Plan review | M1 | Advisor | Approved SOW + PP |
| Requirements review | M2 | Advisor | Approved SRS |
| Design review | M3 | Advisor | Approved SDD |
| Test readiness | M6 | Advisor | Approved test document + traceability |
| Final acceptance | M10 | Committee | Signed PCR (13) |

## 9. Risks

Managed in the Risk Register (document 06); top risks at planning time:

1. Realtime dependency on a third-party free-tier service — mitigated by graceful
   degradation and mock-based E2E
2. Single-developer schedule risk — mitigated by weekly status reporting and scope
   discipline via change requests
3. Free-tier rate limits — mitigated by the keep-alive endpoint and monitoring

## 10. Training

Required tool knowledge (Next.js App Router, Supabase Realtime, Playwright) is acquired
just-in-time; study notes are kept in meeting minutes (04) as evidence.
