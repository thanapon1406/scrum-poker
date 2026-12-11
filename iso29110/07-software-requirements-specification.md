# Software Requirements Specification (SRS)

| | |
| --- | --- |
| **Project** | Clear Vote Application |
| **Document** | ISO/IEC 29110 Basic profile — SI Requirements Analysis work product |
| **Version / Date** | 1.1 — 2026-12-08 |
| **Prepared by** | [STUDENT NAME] |
| **Reviewed by** | [ADVISOR NAME] |
| **Master copy** | CVA-SRS-01 v1.0 (LaTeX, Overleaf) — this file is the repository mirror of the same baseline; the LaTeX copy carries the full narrative, the measurement procedures and the deviation register D-01…D-06 |

## 1. Introduction

### 1.1 Purpose
Specify the functional and non-functional requirements of Clear Vote Application. Every
requirement carries a stable identifier (`FR-###` / `NFR-###`) used for traceability into
the design (document 08) and the automated test cases (`TC-PLAN###`, document 11).

### 1.2 Scope
A free, sign-up-free web application that lets an agile team run a planning-poker
estimation session in real time: create a room, share an invite code, optionally screen
join requests as the host, vote with estimation cards, reveal the consensus, and export a
session summary.

Not in scope, by decision rather than by omission: user accounts and any identity that
survives a session; **direct integration with backlog tools (Jira, Trello, Azure DevOps,
GitHub Issues)** — refusing to bind to those services is exactly what keeps the product
registration-free, so backlog items are typed in and results are handed over as an exported
artefact; native apps; cross-session analytics and velocity; production-scale concurrency
and availability guarantees; independent penetration testing; team-defined card decks.

### 1.3 Definitions
- **Room** — a session identified by an invite code, containing participants, topics, votes
  and the approval setting
- **Host** — the first *approved* participant; controls topics, reveal, reset, notes,
  approval of join requests
- **Participant** — a voting member of a room
- **Observer** — a view-only attendee who does not vote and is not stored; unavailable while
  the room requires approval
- **Pending / Approved / Rejected** — the admission states of a participant row in an
  approval room (a rejected row is retained so the display name stays reserved)
- **Deck** — the fixed card set 0, ½, 1, 2, 3.5, 5, 7, 10.5, 14, 17.5, 21, 40, `?` (unknown),
  `☕` (break). *Open decision:* the proposal text describes a Fibonacci story-point deck
  (CR-009)
- **Consensus result** — the mode of the numeric votes, ties shown "X or Y"

## 2. Overall description

### 2.1 Product perspective
Client-server: Next.js client (browser) → Supabase (PostgreSQL + Realtime websocket).
Identity is session-based (per-browser localStorage), not account-based.

### 2.2 User classes
| Class | Capabilities |
| --- | --- |
| Host | Everything a participant can do, plus topics, reveal, reset, notes, summary, the discussion timer and approval of join requests |
| Participant | Join, vote, change vote, rename self, view results |
| Pending participant | Submitted a join request; sees only the waiting screen until the host decides |
| Observer | View everything; no voting, no management, no database record; disabled in approval rooms |

### 2.3 Constraints
Free-tier services only; no user accounts (per proposal scope); English UI; one session per
room with no production-scale testing and no uptime SLA; human data collected only after
 Chiang Mai University IRB approval, within a four-month frame with a single measurement
occasion; secrecy and host authority must be verifiable by observation, not asserted.

### 2.4 Assumptions
Each browser tab represents one session; users rejoin via the invite code after clearing
browser data. All six migrations (001–006) are applied to the deployed project; skipping
006 breaks room creation because `createRoom` writes `require_approval`.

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

### FR-21
Reserved and unused. Document 06 (Risk Register) cited FR-21 for the keep-alive cron, which
is registered here as FR-20; per the append-only rule the identifier is skipped rather than
renumbered (CR-007).

### FR-22 Approval-mode switch
The host shall turn participant approval on or off at any time — when creating the room or
during the session — and the setting shall persist with the room. Members already approved
shall be unaffected. A failed write shall roll the switch back and show a dismissible error.

### FR-23 Pending join request
When approval mode is on, a newcomer's participant row shall be created with status
`pending`, the host shall be notified through the existing room subscription, and the
applicant shall see a waiting screen. The host shall be admitted without waiting. A restored
`pending` or `rejected` row shall resume on the corresponding screen.

### FR-24 Isolation of unapproved participants
A participant that has not been approved shall not receive or display the room's topics,
roster, votes or session state, and shall not be able to submit a vote. (Technical test T6,
Pending Participant Test.)

### FR-25 Host decision on requests
The host shall approve or reject each request individually. Rejecting keeps the row with
status `rejected` so the display name stays reserved; the applicant shall see the outcome and
may re-send the request or withdraw it, which deletes the row and frees the name. A name that
clashes with a `pending`/`rejected` row belonging to this browser shall be resumed, not
duplicated.

### FR-26 Database-level score concealment
The database shall be configured so that a query under a member's session cannot return the
raw value of an unrevealed vote, and only the host's reveal operation releases values; the
property must hold against direct API calls and network inspection, not merely UI hiding.
**Status: open** — the shipped policies are permissive and the client uses the anon key, so
concealment is currently provided by application logic and subscription scope
(deviation D-01, PR-009, CR-005/CR-009).

### FR-27 Privileged-command refusal
Every control command (reveal, reset, close topic, topic create/select/delete, notes,
approval-mode change, participant approval) issued by a session without host rights shall be
refused and shall leave room data unchanged. The requirement is stated as an observable
outcome, not as an HTTP status code.

## 4. Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-01 | **Usability** — no sign-up; joining a room takes ≤ 2 steps; responsive layout for mobile and desktop |
| NFR-02 | **Performance** — vote/reveal propagation to other clients ≤ 1 s (network permitting); UI interactions respond < 100 ms |
| NFR-03 | **Reliability** — graceful, human-readable error states for room-not-found, duplicate name, join/create/rename failures |
| NFR-04 | **Security** — leakage of raw vote data before reveal = 0 %; unauthorized privileged commands refused = 100 % with no state change; identity is session-based by design; operations endpoint protected by a timing-safe secret comparison. *The database-policy half of this is an open requirement, not a property of the current build (FR-26, D-01)* |
| NFR-05 | **Maintainability** — TypeScript strict mode; ESLint clean; layered structure (lib / services / components / app); ≥ 90 % statement coverage on `lib` |
| NFR-06 | **Portability** — runs in evergreen desktop and mobile browsers |
| NFR-07 | **Testability** — every requirement traceable to automated test cases; E2E runs without external services via a PostgREST-conformant mock |
| NFR-08 | **Data retention** — stale rooms are cleaned up by the `cleanup_old_rooms` database function |
| NFR-09 | **Satisfaction** — five-point Likert by real practitioners, mean ≥ 4.00 **and** S.D. ≤ 1.00 on every aspect (proposal Table 3, D5) |
| NFR-10 | **Perceived independence** — five-item scale, mean ≥ 4.00, S.D. ≤ 1.00; content validity by IOC, consistency by Cronbach's α |
| NFR-11 | **Usability score** — System Usability Scale ≥ 80 / 100 |
| NFR-12 | **Screening latency** — request-to-decision time in approval mode is reported separately from time-to-join |
| NFR-13 | **Personal-data protection** — no e-mail, phone, employee/national ID, identifying IP, photo or health data is stored; study data deleted within 30 days of analysis; withdrawal honoured by deletion; results reported as group statistics only |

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

**UC-05 Approval-gated join** — host turns approval on (FR-22) → newcomer submits a name →
row created `pending`, waiting screen shown, no room data loaded (FR-23/24) → host sees the
request in Room Access → approve → applicant enters automatically (FR-25) — or reject →
applicant sees the decline and may re-send or withdraw (FR-25).

## 6. Traceability

Requirements ↔ design ↔ tests: see document 11 (V&V Traceability Matrix). Implementation
status and the four recorded deviations (D-01, D-03, D-04 open; D-02 closed in run 3; D-05 and D-06 reclassified as design intent) are recorded in §5.1 of the master LaTeX SRS
(CVA-SRS-01 v1.0); nothing in this mirror may claim a property that the deviation register
lists as open.
