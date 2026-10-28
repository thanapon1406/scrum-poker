# Statement of Work (SOW)

| | |
| --- | --- |
| **Project** | Clear Vote Application — real-time agile estimation web application |
| **Document** | ISO/IEC 29110 Basic profile — PM Initiation work product |
| **Version / Date** | 1.0 — 2026-10-06 |
| **Prepared by** | [STUDENT NAME], [STUDENT ID] |
| **Approved by** | [ADVISOR NAME] (Project Advisor) |

## 1. Purpose

This Statement of Work authorizes the software implementation phase ("journey") of the
graduate project *Clear Vote Application*, following the proposal defense. It defines the
scope of deliverables, the acceptance criteria, and the roles involved, in accordance with
the ISO/IEC 29110 Basic profile Project Management (PM) and Software Implementation (SI)
processes.

## 2. Background and problem statement

Agile teams need fast, low-ceremony story-point estimation. Existing tools require
accounts, subscriptions, or heavy setup; dispersed teams need synchronized results without
installing anything. The project delivers a free, sign-up-free Planning Poker web
application with real-time synchronization of participants, votes, and results.

## 3. Objectives

1. Deliver a working web application in which a distributed team can run a complete
   planning-poker session (create/join room → vote → reveal → summarize) without
   registration.
2. Provide host control features (topic management, vote reveal/reset, notes, countdown
   timer with overtime detection) and observer mode.
3. Demonstrate a disciplined VSE software process per ISO/IEC 29110: documented
   requirements, design, traceable automated tests, and project records.

## 4. Scope

**In scope**

- Web application (desktop & mobile browsers) with room creation via 8-character invite code
- Participant, observer, and host roles with distinct capabilities
- 14-card estimation deck (0 … 40, `?`, `☕`) with per-card hour estimates
- Vote cast/change, reveal with mode-based result and tie handling, reset
- Topic management with optional countdown timer and overtime flagging
- Host notes per topic; results copy-as-image; session summary (copy/print)
- Real-time synchronization of participants, topics, and votes (Supabase)
- Automated test suite (unit + end-to-end) with traceability to requirements

**Out of scope**

- User accounts, authentication, and persistent team management
- Integrations (Jira, Slack, etc.), historical analytics across sessions
- Native mobile applications

## 5. Deliverables

| Deliverable | Acceptance criteria |
| --- | --- |
| Source code (Software Component) | Builds on Vercel; type-check and lint clean |
| Test suite | All 182 registered `TC-PLAN###` cases pass; ≥ 90 % statement coverage |
| Documentation set | ISO/IEC 29110 documents 01–13 of this suite complete and consistent |
| User document | Host/participant/observer can run a session using the manual alone |
| Final report & defense | Approved by committee |

## 6. Constraints

- Schedule: journey follows the approved proposal; final defense per faculty calendar
- Technology: Next.js + Supabase (per proposal), free-tier services only
- No budget; all services on free tiers

## 7. Roles and responsibilities

| Role | Assigned to | Responsibility |
| --- | --- | --- |
| Developer / Tester / Project manager | [STUDENT NAME] | All PM + SI activities |
| Project advisor | [ADVISOR NAME] | Reviews SOW, plan, requirements, final deliverables |
| Examining committee | [COMMITTEE] | Accepts final product and report |

## 8. Acceptance

The project is accepted when all deliverables in §5 meet their acceptance criteria and the
Project Closure Report (document 13) is signed by the advisor.

| | |
| --- | --- |
| Student signature / date | ______________________ |
| Advisor signature / date | ______________________ |
