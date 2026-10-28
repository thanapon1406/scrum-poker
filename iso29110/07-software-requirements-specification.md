# Software Requirements Specification (SRS)

| | |
| --- | --- |
| **Project** | Clear Vote Application |
| **Document** | ISO/IEC 29110 Basic profile — SI Requirements Analysis work product |
| **Version / Date** | 1.0 — 2026-10-06 |
| **Prepared by** | [STUDENT NAME] |
| **Reviewed by** | [ADVISOR NAME] |

## 1. Introduction

### 1.1 Purpose
Specify the functional and non-functional requirements of Clear Vote Application. Every
requirement carries a stable identifier (`FR-###` / `NFR-###`) used for traceability into
the design (document 08) and the automated test cases (`TC-PLAN###`, document 11).

### 1.2 Scope
A free, sign-up-free web application that lets an agile team run a planning-poker
estimation session in real time: create a room, share an invite code, vote with story
point cards, reveal the consensus, and export a session summary.

### 1.3 Definitions
- **Room** — a session identified by an invite code, containing participants, topics, votes
- **Host** — the first participant; controls topics, reveal, reset, notes
- **Participant** — a voting member of a room
- **Observer** — a view-only attendee who does not vote and is not stored
- **Deck** — the fixed card set 0, ½, 1, 2, 3.5, 5, 7, 10.5, 14, 17.5, 21, 40, `?` (unknown), `☕` (break)

## 2. Overall description

### 2.1 Product perspective
Client-server: Next.js client (browser) → Supabase (PostgreSQL + Realtime websocket).
Identity is session-based (per-browser localStorage), not account-based.

### 2.2 User classes
| Class | Capabilities |
| --- | --- |
| Host | Everything a participant can do, plus topics, reveal, reset, notes, summary |
| Participant | Join, vote, change vote, rename self, view results |
| Observer | View everything; no voting, no management, no database record |

### 2.3 Constraints
Free-tier services only; no user accounts (per proposal scope); English UI.

### 2.4 Assumptions
Each browser tab represents one session; users rejoin via the invite code after clearing
browser data.

## 3. Functional requirements

### FR-01 Room creation
The system shall create a room and generate a unique invite code of 8 characters drawn
from an unambiguous uppercase alphabet (`123456789ABCDEFGHJKLMNPQRSTUVWXYZ` — excludes
0/O/1-confusable I/l), then redirect the host to `/room/{code}`.

### FR-02 Join room
A user shall join an existing room by entering the invite code (case-insensitive; the
input is normalized to uppercase) or by opening a shareable link `/room/{code}`. An
unknown code shows a "Room Not Found" screen with a way back home.

### FR-03 Display name
A joining user shall provide a display name of 2–50 characters; names must be unique
within a room and duplicates are rejected with a clear message.

### FR-04 Host assignment
The first participant to join a room becomes its host; later joiners are participants.

### FR-05 Session persistence
A returning participant's session shall be restored from browser storage using the
invite code; stale/invalid sessions are cleared and the join screen is shown again.

### FR-06 Observer mode
A user shall be able to join as an observer with a display name but without a database
record, seeing all topics, votes and results, without voting or management rights. The
header shall show an observer badge.

### FR-07 Topic management (host)
The host shall create topics (title ≤ 200 chars, optional description ≤ 500 chars,
optional countdown timer in whole seconds > 0), select exactly one active topic at a
time (activating one deactivates all others and resets the previous unrevealed topic's
timer state), and delete topics after an explicit confirmation. Non-hosts cannot create,
select, or delete.

### FR-08 Estimation deck
The system shall render the fixed 14-card deck (FR list in §1.3) with per-card hour
estimates, colour-coded by value; the `?` and `☕` cards show no estimate.

### FR-09 Voting
A participant shall cast exactly one vote on the active topic and may change it until
reveal (a change updates the existing vote). Every participant sees who has voted (not
what). Votes are disabled after reveal and for observers.

### FR-10 Reveal (host)
The host shall reveal the active topic's votes. The result is the **mode** (most frequent
card) of the numeric votes; special cards (`?`, `☕`) are excluded; ties are displayed as
"X or Y" sorted numerically (e.g. "3.5 or 5"). Reveal stores the result, a completion
timestamp, and the discussion duration. All participants see the results panel.

### FR-11 Reset votes (host)
The host shall reset the active topic: delete all votes, clear the reveal state and
result, restart the discussion timer, and clear local card selection.

### FR-12 Countdown timer & overtime
When the active topic has a timer enabled and discussion has started, the UI shall show
a live countdown. Once the remaining time reaches zero the topic is flagged as overtime
(persisted, exactly once per topic), the badge switches to "Overtime", and overtime is
visible in results and the session summary.

### FR-13 Results display
The revealed results panel shall show the final result, the vote distribution (counts and
percentages, numerically sorted, highest count emphasized), every individual vote with
participant name, the discussion time used, and an overtime badge.

### FR-14 Host notes
The host shall add/edit per-topic notes (stored per topic; whitespace-only input stored
as empty). Notes are visible to everyone; only the host can edit.

### FR-15 Copy results as image
The host shall copy the results panel as a PNG image to the clipboard, excluding the
copy button itself, with success/failure feedback.

### FR-16 Session summary
The host shall open a session summary of all revealed topics showing per-topic result,
discussion time, overtime flag and individual votes, with copy-as-text and print export.

### FR-17 Real-time synchronization
Changes to participants, topics, and votes in a room shall propagate to all connected
clients of that room without reload (Supabase Realtime, channel `room:{roomId}`).

### FR-18 Rename self
A participant shall rename themselves (≥ 2 characters) from the participant list; the
change persists for the session.

### FR-19 Leave room
A user shall leave the room via the header action, clearing the local session and
returning to the home page.

### FR-20 Operations endpoint
A protected health-check endpoint (`/api/cron/keep-alive`) shall accept only requests
with a timing-safe bearer token comparison and report table row counts, the latest room,
and realtime reachability, with no caching.

## 4. Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-01 | **Usability** — no sign-up; joining a room takes ≤ 2 steps; responsive layout for mobile and desktop |
| NFR-02 | **Performance** — vote/reveal propagation to other clients ≤ 1 s (network permitting); UI interactions respond < 100 ms |
| NFR-03 | **Reliability** — graceful, human-readable error states for room-not-found, duplicate name, join/create/rename failures |
| NFR-04 | **Security** — PostgreSQL Row Level Security enabled on all tables; identity is session-based by design decision (no accounts); operations endpoint protected by a timing-safe secret comparison |
| NFR-05 | **Maintainability** — TypeScript strict mode; ESLint clean; layered structure (lib / services / components / app); ≥ 90 % statement coverage on `lib` |
| NFR-06 | **Portability** — runs in evergreen desktop and mobile browsers |
| NFR-07 | **Testability** — every requirement traceable to automated test cases; E2E runs without external services via a PostgREST-conformant mock |
| NFR-08 | **Data retention** — stale rooms are cleaned up by the `cleanup_old_rooms` database function |

## 5. Use cases (primary flows)

**UC-01 Host session** — create room (FR-01) → join with name (FR-03/04) → create topic
(FR-07) → participants vote (FR-09) → reveal (FR-10) → add notes (FR-14) → summary
(FR-16) → reset for next topic (FR-11).

**UC-02 Participant session** — open invite link (FR-02) → join with name (FR-03) →
watch votes fill (FR-17) → vote/change vote (FR-09) → see results (FR-13) → leave (FR-19).

**UC-03 Observer session** — open invite link → join as observer (FR-06) → watch the
session live (FR-17).

**UC-04 Timed discussion** — host creates topic with countdown (FR-07) → selects it
(FR-12) → discussion runs → timer expires → overtime flagged → reveal shows time used
(FR-13).

## 6. Traceability

Requirements ↔ design ↔ tests: see document 11 (V&V Traceability Matrix).
