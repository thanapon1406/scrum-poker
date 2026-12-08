# ISO/IEC 29110 Document Suite — Clear Vote Application

Complete documentation set for the **Clear Vote Application** graduate project, organized according to
the **ISO/IEC 29110 Basic profile** (lifecycle standard for Very Small Entities — VSEs),
aligned with **ISO/IEC 29110-5-1-2** (Software engineering management guidelines — Basic
profile) and, where noted, the documentation content of **ISO/IEC/IEEE 29119-3**.

## 1. The standard in one page

ISO/IEC 29110 targets organizations (or projects) with **1–25 people**. It is split into parts:

| Part | Content |
| --- | --- |
| 29110-1 | Overview |
| 29110-2 | Framework and taxonomy |
| 29110-3 | Assessment and certification |
| 29110-4-1 | Profile specification (Entry profile; -4-2 Basic, etc.) |
| **29110-5-1-2** | **Deployment package guidelines — Basic profile (used by this project)** |
| 29110-6 | Product documentation guidelines |

The **Basic profile** defines two processes:

1. **Project Management (PM)** — initiation, planning, execution & control, closure
2. **Software Implementation (SI)** — requirements analysis, design, construction,
   test & integration, delivery

## 2. Document map (process → deliverable → this repo)

| # | Document | Process / Activity | File |
| --- | --- | --- | --- |
| 01 | Statement of Work (SOW) | PM — Initiation | [`01-statement-of-work.md`](./01-statement-of-work.md) |
| 02 | Project Plan (PP) | PM — Planning | [`02-project-plan.md`](./02-project-plan.md) |
| 03 | Status Report | PM — Execution & Control | [`03-status-report.md`](./03-status-report.md) |
| 04 | Meeting Minutes | PM — Execution & Control | [`04-meeting-minutes.md`](./04-meeting-minutes.md) |
| 05 | Change Request | PM — Execution & Control | [`05-change-request.md`](./05-change-request.md) |
| 06 | Risk Register | PM — Planning & Control | [`06-risk-register.md`](./06-risk-register.md) |
| 07 | Software Requirements Specification (SRS) | SI — Requirements Analysis | [`07-software-requirements-specification.md`](./07-software-requirements-specification.md) |
| 08 | Software Design Document (SDD) | SI — Design | [`08-software-design-document.md`](./08-software-design-document.md) |
| 09 | Software Test Document | SI — Test & Integration | [`09-software-test-document.md`](./09-software-test-document.md) |
| 10 | Software User Document (SUD) | SI — Delivery | [`10-software-user-document.md`](./10-software-user-document.md) |
| 11 | V&V Traceability Matrix | SI — Verification & Validation | [`11-vv-traceability-matrix.md`](./11-vv-traceability-matrix.md) |
| 12 | Problem Report log | SI — Test & Integration | [`12-problem-report.md`](./12-problem-report.md) |
| 13 | Project Closure Report (PCR) | PM — Closure | [`13-project-closure-report.md`](./13-project-closure-report.md) |

Supporting artefacts that live outside this folder:

- **Software Component** (the SI "construction" work product) — the repository itself
- **Test specification & registry** — [`../test/TEST-DOCUMENT.md`](../test/TEST-DOCUMENT.md),
  [`../test/TEST-CASES.md`](../test/TEST-CASES.md) (219 automated cases, `TC-PLAN###`,
  regenerated with `node test/scripts/generate-test-cases.mjs`)
- **Requirements master copy** — the LaTeX SRS `CVA-SRS-01` v1.0 (Overleaf project
  `clear-vote-srs-v1.0`), of which `07-…md` is the repository mirror
- **Architecture details** — [`../ARCHITECTURE.md`](../ARCHITECTURE.md)

## 3. How to use this suite for the thesis journey

1. **At journey start** — finalize `01` (SOW) and `02` (Project Plan) with your advisor;
   fill in your name, student ID and real dates. These map to the tail of your
   proposal (scope/objectives/plan chapter).
2. **During development** — keep `03` (weekly status), `04` (advisor-meeting minutes),
   `05`/`12` (changes and problems) up to date. These become your *evidence of process*
   — examiners at the final defense ask exactly for this.
3. **Before final defense** — update `07` (SRS) and `08` (SDD) to the as-built state,
   confirm `11` (traceability) is complete, and finish `13` (closure report).
4. **Requirements IDs (`FR-###`, `NFR-###`)** and **test case IDs (`TC-PLAN###`)** are the
   two anchors of traceability. Never renumber them; only add.

## 4. Baseline facts used in these documents

- Product: Clear Vote Application — realtime estimation for agile teams, no sign-up
- Stack: Next.js 14 (App Router), React 18, TypeScript, TailwindCSS, Supabase
  (PostgreSQL + Realtime), Vercel
- Quality gates (re-run 2026-12-08): Jest 29 — 19 suites / 216 runs passing, Playwright —
  15 E2E cases passing, 219 registered test cases, 89.17 % statement coverage
  (`lib` 100 %), type-check + ESLint clean
- Requirements: FR-01 – FR-20 and FR-22 – FR-27 (FR-21 reserved-unused), NFR-01 – NFR-13;
  open deviations D-01…D-06 tracked in the SRS §5.1 and in CR-005…CR-009
- Document baseline dates: 2026-10-06 (v1.0 set) → 2026-12-08 (v1.1 revision after the
  host-approval feature and the claim reconciliation)
