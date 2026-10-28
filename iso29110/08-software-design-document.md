# Software Design Document (SDD)

| | |
| --- | --- |
| **Project** | Clear Vote Application |
| **Document** | ISO/IEC 29110 Basic profile — SI Design work product |
| **Version / Date** | 1.0 — 2026-10-06 |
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
sorted numerically.

## 3. Data model

Four tables (Row Level Security enabled on all; `updated_at` maintained by trigger):

| Table | Key columns | Notes |
| --- | --- | --- |
| `rooms` | `id` (uuid), `invite_code` (unique), `is_active` | Created by the client with the generated code |
| `participants` | `id`, `room_id → rooms`, `display_name`, `is_host`, `joined_at`, `last_seen_at` | Uniqueness of display name per room enforced by check + pre-check UX |
| `topics` | `id`, `room_id`, `title`, `description`, `is_active`, `is_revealed`, `average_score`, `timer_enabled`, `timer_seconds`, `discussion_started_at`, `completed_at`, `discussion_duration_seconds`, `is_overtime` | One active topic per room at a time (application-managed) |
| `votes` | `id`, `topic_id`, `participant_id`, `vote_value`, `updated_at` | One vote per participant per topic (application-managed: update instead of insert) |

Database functions: `calculate_topic_average`, `cleanup_old_rooms` (NFR-08).

## 4. Module design

### 4.1 `lib/` — pure domain logic (no I/O; fully unit-tested)
- `generateInviteCode(length)` — unambiguous alphabet, nanoid-backed (FR-01)
- `calculateAverage(votes)` / `formatAverageResult(votes)` — mode + tie handling (FR-10)
- `formatDuration`, `formatDate`, `formatRelativeTime` — display formatting (FR-12/13)
- `getVoteCardColor`, `getProgressBarColor` — value→colour mapping (FR-08)
- `copyToClipboard` — promise-boolean clipboard wrapper (FR-15)

### 4.2 `services/` — typed data access (thin wrappers over supabase-js query builder)
- `rooms.service` — create room, get by invite code, realtime channel subscription
  (`subscribeToRoomEvents` wires `postgres_changes` on participants/topics/votes)
- `participants.service` — list/get/find/count/create/rename
- `topics.service` — list, list revealed with embedded votes, create/update/deactivate-all/delete
- `votes.service` — list with embedded participant, create/update/delete-by-topic

### 4.3 `components/` — presentation (client components)
| Component | Responsibility | Requirements |
| --- | --- | --- |
| `RoomHeader` | Room identity, role badges, copy invite link, leave | FR-02/06/19 |
| `ParticipantList` | Roster, avatar, voted status, host crown, self-rename | FR-09/17/18 |
| `TopicManager` | Topic CRUD + selection + timer fields + badges (host only actions) | FR-07/12 |
| `VotingCard` | Single card: value, estimate label, selection, disabled state | FR-08/09 |
| `HostControls` | Reveal / reset affordances with enable/disable logic | FR-10/11 |
| `ResultsPanel` | Final result, distribution, individual votes, notes, copy-as-image | FR-10/13/14/15 |
| `SessionSummary` | Revealed-topics modal with text/print export | FR-16 |

### 4.4 `app/` — routing & orchestration
- `app/page.tsx` — home: create room / join by code (FR-01/02)
- `app/room/[inviteCode]/page.tsx` — the room controller: loading/not-found/join screens;
  restored sessions; voting orchestration (insert-vs-update); reveal/reset/topic-selection
  flows; timer tick + overtime flagging effect (exactly once per topic via ref guard);
  realtime wiring; observer mode
- `app/api/cron/keep-alive/route.ts` — protected health report (FR-20)

## 5. Key flows

### 5.1 Room creation → host join (FR-01/04)
Generate code → `insert rooms` → redirect `/room/{code}` → join screen → duplicate-name
check → `count participants` = 0 → `insert participants (is_host: true)` → store
`participant_{code}` in localStorage → load topics/votes → subscribe realtime channel.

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

## 6. Verification approach

Each module maps to automated tests (see document 11 for the full matrix): lib functions
are tested as pure units; services at the query-builder contract level; components via
React Testing Library with mocked services; the room page with all services mocked; and
end-to-end journeys in Playwright against an in-memory PostgREST mock that mirrors the
production REST contract (filters, embeds, single-row semantics, error semantics).
