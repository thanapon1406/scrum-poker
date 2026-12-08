# Software Design Document (SDD)

| | |
| --- | --- |
| **Project** | Clear Vote Application |
| **Document** | ISO/IEC 29110 Basic profile — SI Design work product |
| **Version / Date** | 1.1 — 2026-12-08 |
| **Prepared by** | [STUDENT NAME] |
| **Reviewed by** | [ADVISOR NAME] |

## 1. Introduction

This document describes the as-built software design of Clear Vote Application, realizing
the requirements of document 07. System-level diagrams and the complete data flow are
maintained in [`ARCHITECTURE.md`](../ARCHITECTURE.md); this document focuses on the
design decisions, module decomposition and data model needed to understand and maintain
the code.

## 2. Architecture overview

Client-server with a serverless backend:

```
Browser (Next.js App Router, React 18, client components)
  ├── UI layer: app/ pages + components/ (presentation, local state)
  ├── Service layer: services/*.service.ts (typed data access over supabase-js)
  ├── Shared logic: lib/ (pure functions: codes, statistics, formatting)
  └── supabase-js: REST (PostgREST) + Realtime websocket
        ↓
Supabase: API gateway → PostgreSQL (4 tables, RLS, triggers, functions)
          + Realtime server (change data capture → room channels)
```

**Design decision D1 — client-side orchestration.** The room page (client component)
owns session state and orchestration; the backend is a thin, secure data store. This
removes the need for custom server infrastructure and fits the free-tier constraint.

**Design decision D2 — session-based identity.** Participants are identified by a
database row created at join time and remembered in `localStorage` keyed by invite code
(`participant_{code}`). No accounts (SRS NFR-04).

**Design decision D3 — result = mode, not mean.** The final result is the most frequent
numeric card (planning-poker consensus practice, CR-001), with ties joined "X or Y"
sorted numerically. The function is still named `calculateAverage` and the column
`average_score`, which is a known naming defect kept for stability (CR-001, SRS D-04).

**Design decision D4 — participant admission is a state machine, enforced in the
application.** Joining is not a single insert: a row is created as `pending` when the room
requires approval and as `approved` otherwise, and only `approved` rows receive room
content. The states are `pending → approved`, `pending → rejected`, `rejected → pending`
(request again) and `pending|rejected → (deleted)` (withdraw). Enforcement lives in the
room page and the participant service, **not** in the database policies — see SRS §5.1
deviation D-01 and CR-005. The applicant learns the decision from a Realtime subscription
filtered to its own row, with a 3-second re-read of that row as a fallback if the socket
drops.

## 3. Data model

Four tables (Row Level Security enabled on all; `updated_at` maintained by trigger):

| Table | Key columns | Notes |
| --- | --- | --- |
| `rooms` | `id` (uuid), `invite_code` (unique), `is_active`, `require_approval` | Created by the client with the generated code; `require_approval` defaults to `false` (FR-22) |
| `participants` | `id`, `room_id → rooms`, `display_name`, `is_host`, `status`, `joined_at`, `last_seen_at` | `status ∈ {pending, approved, rejected}` with a CHECK constraint, default `approved` so pre-migration rows keep working (FR-23/25); uniqueness of display name per room enforced by the UNIQUE constraint + pre-check UX |
| `topics` | `id`, `room_id`, `title`, `description`, `is_active`, `is_revealed`, `average_score`, `timer_enabled`, `timer_seconds`, `discussion_started_at`, `completed_at`, `discussion_duration_seconds`, `is_overtime` | One active topic per room at a time (application-managed) |
| `votes` | `id`, `topic_id`, `participant_id`, `vote_value`, `updated_at` | One vote per participant per topic (application-managed: update instead of insert) |

Migrations are applied in order and all of them are required by the current build:
`001_initial_schema` → `002_enable_realtime` → `003_public_api_grants` →
`004_add_topic_timer_fields` → `005_add_overtime_flag` → `006_add_host_approval`.
Skipping 006 breaks room creation, because `createRoom` writes `require_approval`.

Database functions: `calculate_topic_average`, `cleanup_old_rooms` (NFR-08).

## 4. Module design

### 4.1 `lib/` — pure domain logic (no I/O; fully unit-tested)
- `generateInviteCode(length)` — unambiguous alphabet, nanoid-backed (FR-01)
- `calculateAverage(votes)` / `formatAverageResult(votes)` — mode + tie handling (FR-10)
- `formatDuration`, `formatDate`, `formatRelativeTime` — display formatting (FR-12/13)
- `getVoteCardColor`, `getProgressBarColor` — value→colour mapping (FR-08)
- `copyToClipboard` — promise-boolean clipboard wrapper (FR-15)

### 4.2 `services/` — typed data access (thin wrappers over supabase-js query builder)
- `rooms.service` — create room (with the `require_approval` choice), get by invite code,
  `setRoomRequireApproval`, realtime channel subscription
  (`subscribeToRoomEvents` wires `postgres_changes` on participants/topics/votes)
- `participants.service` — list / list-by-status / get / find-by-name (returns `status`) /
  count approved / create (with `status`) / rename / `approveParticipant` /
  `rejectParticipant` / `resubmitJoinRequest` / `removeParticipant` /
  `subscribeToParticipantStatus` (row-scoped)
- `topics.service` — list, list revealed with embedded votes, create/update/deactivate-all/delete
- `votes.service` — list with embedded participant, create/update/delete-by-topic

### 4.3 `components/` — presentation (client components)
| Component | Responsibility | Requirements |
| --- | --- | --- |
| `RoomHeader` | Room identity, role badges, copy invite link, leave | FR-02/06/19 |
| `ParticipantList` | Roster of approved members, avatar, voted status, host crown, self-rename | FR-09/17/18 |
| `AccessControlPanel` | Host-only Room Access card: approval-mode switch, join-request list with approve/reject, waiting badge | FR-22/23/25 |
| `TopicManager` | Topic CRUD + selection + timer fields + badges (host only actions) | FR-07/12 |
| `VotingCard` | Single card: value, estimate label, selection, disabled state | FR-08/09 |
| `HostControls` | Reveal / reset affordances with enable/disable logic | FR-10/11 |
| `ResultsPanel` | Final result, distribution, individual votes, notes, copy-as-image | FR-10/13/14/15 |
| `SessionSummary` | Revealed-topics modal with text/print export | FR-16 |

### 4.4 `app/` — routing & orchestration
- `app/page.tsx` — home: create room (with the optional "require my approval" choice) /
  join by code (FR-01/02/22)
- `app/room/[inviteCode]/page.tsx` — the room controller: loading/not-found/join screens;
  restored sessions; the join-request state machine (`none` / `pending` / `rejected`) with
  its waiting and declined screens; voting orchestration (insert-vs-update);
  reveal/reset/topic-selection flows; timer tick + overtime flagging effect (exactly once
  per topic via ref guard); realtime wiring; observer mode; host-only Room Access panel
- `app/api/cron/keep-alive/route.ts` — protected health report (FR-20)

## 5. Key flows

### 5.1 Room creation → host join (FR-01/04)
Generate code → `insert rooms (require_approval)` → redirect `/room/{code}` → join screen →
duplicate-name check (returns `status`) → `count participants WHERE status='approved'` = 0 →
`insert participants (is_host: true, status: 'approved')` → store `participant_{code}` in
localStorage → load topics/votes → subscribe realtime channel.

### 5.2 Voting (FR-09)
Click card → existing vote for `(topic, self)`? update : insert → optimistic local
selection → reload votes → broadcast updates other clients (voted status only).

### 5.3 Reveal (FR-10)
Host clicks reveal → compute mode from current votes → compute discussion duration
(`now − discussion_started_at`) → `update topics {is_revealed, average_score,
completed_at, discussion_duration_seconds}` → reload topics → results panel everywhere.

### 5.4 Timer & overtime (FR-12)
While an active, unrevealed timed topic has `discussion_started_at`, a 1-second tick
recomputes remaining time. When it hits zero and `is_overtime` is not yet set, the client
persists `update topics {is_overtime: true}` exactly once (ref guard; reset on failure
and when the active topic changes).

### 5.5 Topic selection (FR-07)
Deactivate all topics in room → if previous active topic is unrevealed, reset its timer
state → activate selected topic (fresh `discussion_started_at` unless already revealed).

### 5.6 Realtime (FR-17)
Single channel `room:{roomId}` with `postgres_changes` listeners for participants
(filtered by room), topics (filtered by room) and votes (all); each event triggers the
corresponding reload. The contract is pinned by TC-PLAN040–041.
**Known defect:** the votes listener lacks a room filter, so vote events of other rooms are
delivered to every client (PR-006 / SRS deviation D-02); the UI ignores them, but the
payload is present and this weakens the secrecy claim until the filter is added.

### 5.7 Join request lifecycle in an approval room (FR-22 – FR-25)
Applicant submits a name → name clash with an **approved** member is rejected; a clash with
a `pending`/`rejected` row is treated as this browser's own earlier request and resumed →
otherwise `insert participants (status: 'pending')` when the room gates and the applicant is
not the host → the client stores the row id, shows the waiting screen and **loads no room
data** (no `getTopicsByRoomId`, no `subscribeToRoomEvents`) → the host's room channel
delivers the participant INSERT and the request appears in the Room Access panel →
`approveParticipant` sets `status='approved'` → the applicant's row-scoped subscription (or
the 3-second fallback read) observes the change and only then enters the room and subscribes
normally. Reject keeps the row and shows the declined screen; "request again" re-opens it as
`pending`; "cancel" deletes the row and frees the name. Toggling the mode writes
`rooms.require_approval` optimistically and rolls the switch back if the write fails.

## 6. Verification approach

Each module maps to automated tests (see document 11 for the full matrix): lib functions
are tested as pure units; services at the query-builder contract level; components via
React Testing Library with mocked services; the room page with all services mocked; and
end-to-end journeys in Playwright against an in-memory PostgREST mock that mirrors the
production REST contract (filters, embeds, single-row semantics, error semantics).

The join-approval state machine is verified at unit level (TC-PLAN190 – TC-PLAN201 cover
the applicant side: pending insert, restored pending row, promotion on approval, declined
re-request, withdrawal, host-determination guard; TC-PLAN202 – TC-PLAN208 cover the host
panel; TC-PLAN210 – TC-PLAN220 cover the service contracts). The E2E suite does not yet
exercise approval mode, which is the residual manual verification recorded in document 11.
