# Software Design Document (SDD)

| | |
| --- | --- |
| **Project** | Clear Vote Application for Distributed Agile Teams |
| **Document** | ISO/IEC 29110 Basic profile — SI Design work product |
| **Version / Date** | 1.3 — 2026-12-11 |
| **Prepared by** | [STUDENT NAME] |
| **Reviewed by** | [ADVISOR NAME] |
| **Long form** | LaTeX SDD v1.0 (Overleaf project `clear-vote-sdd`, 40 pp.) — same identifier scheme, more prose and diagrams |
| **Consistency basis** | Proposal v.3.4, SRS v1.0 (`07-...`), IEEE paper draft, `ARCHITECTURE.md`, migrations 001–006 |

> **Identifier scheme (shared with the LaTeX SDD).** `FR-nn` / `NFR-nn` come from
> document 07 and are never renumbered here (`FR-21` is vacant). Design elements are
> `DD-nn` design decisions, `MOD-nn` modules, `ALG-nn` algorithms, `IF-nn` interfaces,
> `QA-n` quality scenarios, `T-n` test classes, `D-nn` deviations. Cross-document
> records: `CR-nnn` (doc 05), `R-nn` (doc 06), `PR-nnnn` (doc 12), `TC-PLANnnn` (doc 09/11).

## 1. Introduction

This document describes the **as-built** software design of Clear Vote Application,
realising the requirements of document 07 and the design intent of proposal v.3.4.
System-level diagrams and the complete data flow are maintained in
[`ARCHITECTURE.md`](../ARCHITECTURE.md); this document carries the design rationale,
the module decomposition, the data model and the traceability needed to maintain the
code and to defend the design in the independent-study examination.

**Scope of the design.** Real-time voting room, no-login joining, optional host
approval, topic/timer management, reveal and consensus, summary and export, plus the
secrecy and access-control behaviour that the proposal claims.
**Out of scope by design** (proposal 8.2.5): direct integration with Jira / Trello /
Azure DevOps / GitHub Issues, cross-session identity, single sign-on, host-rights
recovery after the host leaves, content moderation, load testing beyond a few dozen
concurrent clients, and any security certification.

## 2. Design overview

### 2.1 Goals, in the order the research needs them
1. Start a round in seconds — no registration, no install (FR-05, NFR-01).
2. Make independence structural, not polite — scores invisible before reveal (FR-26).
3. One person owns the ceremony — topics, reveal, reset, close (FR-27), roster screened
   when the room is gated (FR-22–FR-25).
4. Produce something usable in the next planning step — one action yields a complete
   record (FR-13, FR-14).
5. Keep it small enough to build and verify alone — no application server of our own.

### 2.2 Constraints
Next.js App Router on Vercel; Supabase (PostgreSQL + PostgREST + Realtime) as the only
backend; the browser holds the published `anon` key; one developer; four months
(Nov 2026 – Feb 2027); human data collection gated on ethics approval (doc 07 NFR-13).

### 2.3 Architectural pattern
Two-tier cloud-native: presentation tier (Next.js) + managed data tier (Supabase);
clients mutate through PostgREST and observe through Realtime WebSockets. Rejected:
three-tier REST of our own (schedule), self-hosted monolith (operations), WebRTC only
(no durable record), serverless per action (cold starts hurt the time-to-join measure).
The rejected options are exactly what we would need for server-side `403` responses and
per-IP rate limiting — stated as a limitation, not as a feature.

### 2.4 Design decisions (DD)
| ID | Decision | Consequence / refs |
| --- | --- | --- |
| DD-01 | PostgREST is the only data plane; no author-written API | Fast; no place to enforce authorisation or return HTTP codes → `D-01`, `R-08` |
| DD-02 | Identity = a row per room + `localStorage` key `participant_{code}`; no accounts | Meets NFR-01; no cross-session identity; name uniqueness via `UNIQUE(room_id, display_name)` |
| DD-03 | Score stored as a row in `votes.vote_value` (**TEXT**), visibility gated by `topics.is_revealed` | Secrecy is a read-path property → §6, `ALG-02` |
| DD-04 | Host = first **approved** participant; flag persisted on the row | Client-asserted until an RPC exists → `D-01` |
| DD-05 | Approval is a `status` column on `participants`, not a separate table | One migration, defaults keep old rows valid → migration 006, `ALG-05` |
| DD-06 | "Voted" must be visible while the score is not | Requires the signal to come from a source other than the `votes` payload → `D-02` |
| DD-07 | Consensus = **mode**, computed client-side; `calculate_topic_average()` also exists in the DB (001:186) | The DB function is not the UI's source of truth; naming defect `average_score` → `CR-001`, `D-04` |
| DD-08 | Export renders the summary DOM to an image (+ text, print) | One click, no headless browser; completeness asserted as fields, not file format → `T-4` |
| DD-09 | Rooms expire via `cleanup_old_rooms()` (001:206), a soft close | Longer window than the ethics statement → `D-05` |
| DD-10 | Host notes live in `topics.description` | Zero migration, but the raw select returns them before reveal → `D-06` |

### 2.5 Quality scenarios (QA)
`QA-1` join-to-votable ≤ 10 s mean (`T-1`) · `QA-2` no score in payload before reveal
(`T-2`) · `QA-3` host command refused **and state unchanged** (`T-3`) · `QA-4` pending
joiner receives no room data (`T-6`) · `QA-5` export complete in one action (`T-4`) ·
`QA-6` socket loss → reconnect + 3 s reconciliation poll.

## 3. Architecture

```
Browser (Next.js App Router, React 18, client components)
  ├── UI layer      app/ pages + components/   (presentation, local state)
  ├── Service layer services/*.service.ts      (the ONLY Supabase callers)
  ├── Domain        lib/ (pure: codes, mode maths, formatting)  types/ (schema mirrors)
  └── supabase-js   REST (PostgREST) + Realtime WSS
        ↓
Supabase  API gateway → PostgreSQL 4 tables, RLS (permissive today), triggers,
          functions (calculate_topic_average, cleanup_old_rooms)
          + Realtime server → channels `room:{roomId}` and `participant-status:{id}`
Vercel     static/edge rendering + one serverless route (cron keep-alive, IF-03)
```

Layers depend downward only: components never touch Supabase; `lib/` is side-effect
free and unit-testable without mocks. Modules: `MOD-01` room page, `MOD-02` lobby,
`MOD-03` `AccessControlPanel`, `MOD-04` `TopicManager`, `MOD-05` `SessionSummary` +
`ResultsPanel`, `MOD-06` `rooms.service`, `MOD-07` `participants.service`,
`MOD-08` `topics.service`, `MOD-09` `votes.service`, `MOD-10` `lib/utils`,
`MOD-11` `types/`, `MOD-12` `VotingCard`, `MOD-13` `ParticipantList`,
plus `RoomHeader` and `HostControls` in MOD-01's subtree.

## 4. Data design

All four tables have RLS enabled and `updated_at` maintained by trigger.

| Table | Columns that matter to the design | Notes |
| --- | --- | --- |
| `rooms` | `id` uuid PK, `invite_code TEXT UNIQUE NOT NULL`, `is_active`, `created_at`, `require_approval BOOLEAN NOT NULL DEFAULT false` | `require_approval` from migration 006 (FR-22) |
| `participants` | `id`, `room_id → rooms`, `display_name`, `is_host`, `joined_at`, `last_seen_at`, `status TEXT NOT NULL DEFAULT 'approved'` | `status ∈ {pending, approved, rejected}` CHECK; `UNIQUE(room_id, display_name)`; index `(room_id, status)` |
| `topics` | `id`, `room_id`, `title`, `description`, `is_active`, `is_revealed`, `average_score DECIMAL(5,2)`, `completed_at`, `timer_enabled BOOLEAN DEFAULT false`, `timer_seconds`, `discussion_started_at`, `discussion_duration_seconds`, `is_overtime BOOLEAN DEFAULT false` | one active topic per room (application-managed); timer fields from 004, `is_overtime` from 005 |
| `votes` | `id`, `topic_id`, `participant_id`, `vote_value TEXT NOT NULL`, `created_at`, `updated_at` | **`UNIQUE(topic_id, participant_id)`** — one vote per voter per round is a database guarantee, not a convention; the UI updates instead of inserting |

`vote_value` is **text** because the deck contains non-numeric cards: `'?'` and `'☕'`
alongside numbers, and the half-point card is the literal `'1/2'` (`types/index.ts`
`VOTE_VALUES`, 14 cards). `calculate_topic_average()` therefore casts only
`vote_value ~ '^[0-9]+$'` rows. The comment at `001:71` listing a Fibonacci deck is
stale — see `D-04`.

Migrations are applied **in order and all are required**: `001_initial_schema` →
`002_enable_realtime` → `003_public_api_grants` → `004_add_topic_timer_fields` →
`005_add_overtime_flag` → `006_add_host_approval`. Skipping 006 breaks room creation,
because `createRoom` writes `require_approval`.

## 5. Component and interface design

`lib/utils.ts` — `generateInviteCode(length)` maps `nanoid()` characters through a
33-character alphabet (`123456789ABCDEFGHJKLMNPQRSTUVWXYZ`, no look-alikes) using `%`;
8 characters ≈ 40.4 bits nominal, non-uniform in practice (`D-04`/§7.3) → switch to
`customAlphabet`; `calculateAverage` / `formatAverageResult` = mode with ties joined
"X or Y" numerically sorted (naming defect kept deliberately, `CR-001`); colour and
duration formatters; `copyToClipboard`.

`services/` — `rooms.service`: create (with the approval choice), `getRoomByInviteCode`,
`setRoomRequireApproval`, `subscribeToRoomEvents` on channel `room:{roomId}`.
`participants.service`: list, list-by-status, find-by-name (returns `status`), count
approved, create, rename, `approveParticipant`, `rejectParticipant`,
`resubmitJoinRequest`, `removeParticipant` (FR-19), `subscribeToParticipantStatus` on
channel `participant-status:{participantId}`.
`topics.service`: list, list revealed with embedded votes, create/update/deactivate-all/
delete, `getRevealedTopicsOrdered`.
`votes.service`: list with embedded participant, create/update, delete-by-topic.

`components/` — `RoomHeader` (identity, role badge, copy link, leave),
`ParticipantList` (approved roster, voted status, host crown, self-rename),
`AccessControlPanel` (host-only Room Access card: mode switch, request queue, approve /
reject), `TopicManager` (topic CRUD, selection, timer fields), `VotingCard` (one card,
estimate label, disabled state), `HostControls` (reveal / reset affordances),
`ResultsPanel` (result, distribution, individual votes, notes, copy as image),
`SessionSummary` (revealed-topics view with text and print export).

`app/` — `page.tsx` lobby (create with optional approval, join by code, observer);
`room/[inviteCode]/page.tsx` the controller (loading / not-found / join / waiting /
declined screens, restored session, voting orchestration, reveal/reset/topic selection,
timer tick with a ref guard so overtime is persisted once, realtime wiring, host-only
panel); `api/cron/keep-alive/route.ts` bearer-protected health report (FR-20).

Interfaces: `IF-01` PostgREST HTTPS (anon key) · `IF-02` Realtime WSS ·
`IF-03` Vercel Cron probe (constant-time secret compare) · `IF-04` clipboard / print ·
`IF-05` Google Forms (survey, outside the system). Internal contracts `IF-06`–`IF-11`
are in the LaTeX SDD §6.2.

## 6. Algorithms (behaviour, not pseudocode)

**ALG-01 join & eligibility.** Resolve room by code → if missing/unusable, terminal
screen → restore `participant_{code}` from `localStorage` → if our row is `pending`,
render the waiting screen and **issue no topic, roster or vote read**; if `rejected`,
render the declined screen; else continue → name clash with an approved member is
rejected, a clash with a pending/rejected row is resumed as our own request → in a gated
room insert with `status='pending'`, otherwise insert with `status='approved'` and
`is_host = (approved count = 0)` → subscribe and start the presence heartbeat.

**ALG-02 vote & reveal gate.** Only an active, unrevealed topic accepts a vote from an
approved participant; the mutation is an upsert on `(topic_id, participant_id)`, so a
double click cannot create a second score. Other clients see the *voted* flag, never the
value, while unrevealed.

**ALG-03 reveal & consensus.** Host → `ALG-04` gate → compute mode from current votes and
`discussion_duration_seconds = now − discussion_started_at` → update
`{is_revealed, average_score, completed_at, discussion_duration_seconds}` → clients reload
topics and then scores.

**ALG-04 authority gate.** Control commands require `is_host`; today the check is
evaluated client-side with mutations reachable through PostgREST, so the contract stated
everywhere in this suite is **"the command is refused and the room state is unchanged"**
— deliberately not an HTTP status. Target: a host-verifying RPC (`D-01`).

**ALG-05 approval workflow.** Host lists `status='pending'` for the room; approve sets
`approved` (host flag untouched); reject keeps the row so the name stays reserved;
resubmit moves `rejected → pending`; cancel deletes the row; toggling the mode writes
`rooms.require_approval` optimistically and rolls the switch back on failure. Already
approved members are not retroactively gated.

**ALG-06 timer & overtime.** A 1-second tick derives remaining time from server
timestamps; on reaching zero with `is_overtime = false` the client persists the flag
exactly once (ref guard, reset on failure and on topic change).

**ALG-07 summary composition.** Room identifier, generated timestamp, per revealed topic
in completion order: title, per-participant values, consensus result, host notes,
discussion time and overtime flags → rendered as image, text or print. **No external
backlog is written** (proposal 8.2.5).

## 7. Cross-cutting design

### 7.1 Secrecy chain (FR-26)
Four stages must all hold: (1) not rendered, (2) not queried, (3) not transported,
(4) not reachable through the API. Stages 1–2 hold; **stage 3 currently fails for the
`votes` listener, which has no room filter** (`D-02`, `PR-006`) — the fix is to filter
`votes` per room or topic, or to move the voted signal to `participants` (`DD-06`).
Stage 4 requires the restrictive policy in doc 07 §5 (`D-01`).

### 7.2 Capability matrix (FR-27, FR-22–FR-25)
Host-only: topic create/edit/delete, activate, reveal, reset, close, notes, approve /
reject, mode toggle, remove participant. Member: cast one score, see roster, rename
self, leave. Pending: nothing but its own status. Observer: read-only and **disabled in
gated rooms** (an observer has no row to approve).

### 7.3 Token strength
`invite_code` is a capability token: unguessable within the room's short lifetime, not
cryptographically strong. Nominal 8 × 33 ≈ 40.4 bits; the modulo sampler is biased
(simulation: ~28 distinct characters observed, frequency ratio ≈ 3, ≈ 38.1 effective
bits). No public room listing exists and no rate limiting exists at the application
layer (no API tier to place it in, `DD-01`).

### 7.4 Concurrency
`UNIQUE(topic_id, participant_id)` removes the double-vote hazard. Two clients activating
different topics resolve last-write-wins, mitigated by deactivate-before-activate.
A vote arriving during reveal is ordered by completion timestamp. No host transfer: if
the host leaves, nobody can reveal (limitation, not defect).

### 7.5 Fault tolerance and time
Reconnect plus 3-second poll; failed mutations roll back optimistic state; no offline
queue. All persisted times are `timestamptz` written by the database, so durations in the
export are not client-clock dependent.

## 8. Traceability and verification

Requirements → design → tests (full matrix in doc 11; LaTeX SDD §8.1):

| Requirement | Element | Verification |
| --- | --- | --- |
| FR-01–FR-03, FR-22 | MOD-02, MOD-06, `rooms.require_approval` | unit + TC-PLAN210–212 |
| FR-04–FR-06, FR-23–FR-24 | MOD-01 `ALG-01`, MOD-07 | TC-PLAN190–201 |
| FR-07–FR-10, FR-26 | MOD-09, `VotingCard`, `ALG-02` | unit + `T-2` |
| FR-11–FR-17 | MOD-04, MOD-05, MOD-08, `ALG-03/05/06/07` | unit + `T-4` |
| FR-18–FR-20 | MOD-01, MOD-07 (`removeParticipant`), IF-03 | unit + e2e |
| FR-21 | *vacant* — do not reuse | — |
| FR-25 | `participants.status`, MOD-03 | TC-PLAN202–208, 213–220 |
| FR-27 | `ALG-04` | `T-3` (manual/scripted) |
| NFR-01 | route + query structure | `T-1` |
| NFR-04 / NFR-13 | `ALG-04` / retention + minimisation | `T-3` / ethics form |
| NFR-09–NFR-12 | survey instruments, approval latency | `T-5`, `T-6` |

Suite status: 19 Jest suites, 216 tests passing; coverage ≈ 89.2 % statements (`lib`
100 %, `services` ≈ 98.5 %, room page ≈ 84 %); 15 Playwright journeys. Registry
`TC-PLAN001`–`219`, next free `TC-PLAN221`, gap at `TC-PLAN189` (see `PR-008`).
**Caveat:** service and component tests mock Supabase, so they cannot evidence `T-2` or
`T-3`; those need database-level assertions (open item in doc 05 / `R-08`).

## 9. Deviations, defects and open items

| ID | Claim vs reality | Closure |
| --- | --- | --- |
| `D-01` | Policies are permissive (`USING (true)`) and the anon key is public, so secrecy and host authority are enforced in the application, not the database | restrictive policy + host-verifying RPC, or restate as application gating (decided: gated wording; `CR-005`) |
| `D-02` | `votes` Realtime listener lacks a room filter → values of other rooms are transported (`PR-006`) | add filter or move signal (`DD-06`) — blocks `T-2` |
| `D-03` | Host approval implemented and manually verified; **migration 006 must be applied on the deployed project** | apply migration |
| `D-04` | Deck: `VOTE_VALUES` is a 14-card story-point/hour set (`'1/2'`, `'?'`, `'☕'`) while the proposal text and the stale `001:71` comment say Fibonacci | choose one; propagate to proposal, SRS, paper, questionnaire |
| `D-05` | Cleanup is a 7-day **soft** close and the join path does not test `is_active`; retention wording in the ethics form differs | wire the schedule, add the active check |
| `D-06` | Host notes in `topics.description` are returned by a raw select before reveal | separate column or gated read |

Related records: `CR-001` (mode naming), `CR-004` (approval feature), `CR-005`
(security wording), `CR-007` (FR-21 vacant), `R-08`–`R-13`, `PR-006`–`PR-009`.
Limitations: per-room identity only, presence by heartbeat, one session per room row,
client-side aggregation as the definition of the metric, no load testing.

## 10. Figures

Draw or export from the running deployment and reference here: context (`ARCHITECTURE.md`),
deployment (`DEPLOYMENT.md`), ERD (migrations 001 + 006), screen flow with the approval
decision, sequence for join-under-approval, sequence for vote/reveal, screenshots F1–F4.
The LaTeX SDD §Appendix C lists each with its source of truth and suggested tool.

## 11. Change log for v1.2

Regenerated to match the LaTeX SDD: shared identifier scheme (DD/MOD/ALG/IF/QA/T/D),
design goals, constraints, pattern alternatives, quality scenarios, capability matrix,
token-strength analysis, full traceability and deviation tables. Corrected against the
code: `vote_value` is TEXT with `'1/2'`/`'?'`/`'☕'` cards and `UNIQUE(topic_id,
participant_id)` exists (so the LaTeX "missing constraint" note is closed);
`completed_at` / `discussion_duration_seconds` / `timer_enabled` / `is_overtime` are
persisted columns; `calculate_topic_average()` and `cleanup_old_rooms()` exist in 001;
migrations 003–005 named; identity restored from `localStorage` key `participant_{code}`;
channels are `room:{roomId}` and `participant-status:{participantId}`; component names
resolved (`VotingCard`, `ParticipantList`, `RoomHeader`, `HostControls`, `ResultsPanel`);
`removeParticipant` confirmed present (FR-19); suite counts 19/216, ≈89.2 %.
