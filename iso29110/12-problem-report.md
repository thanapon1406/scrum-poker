# Problem Report Log

> ISO/IEC 29110 SI — Test & Integration work product. Every defect found by testing (or
> in review) gets a `PR-###` entry. E2E failures reproduce from the Playwright trace and
> error-context snapshot under `test-results/`. Close entries with the fix evidence
> (test case IDs that now pass).

## Template

```markdown
## PR-### — [title] — [open | fixed | wontfix]

- **Found:** [date, by which activity/test]
- **Severity:** [high = blocks a journey | medium = wrong behaviour with workaround | low = cosmetic/polish]
- **Affected:** [component/module, requirements FR-###]
- **Description:** [observed vs expected]
- **Root cause & fix:** [filled when fixed]
- **Evidence:** [test case IDs, commit]
```

---

## PR-001 — Tie-breaking in `calculateAverage` returns the smaller tied value — fixed (documented behaviour)

- **Found:** 2026-10-05, unit testing of vote statistics
- **Severity:** medium
- **Affected:** `lib/utils.ts` — `calculateAverage`, FR-10
- **Description:** on a tie (e.g. 3.5 and 5), the persisted `average_score` is produced by
  `parseFloat("3.5 or 5")`, i.e. the smallest tied value — surprising but stable and
  consistent with the displayed "3.5 or 5" string.
- **Root cause & fix:** the number-typed DB column cannot hold "3.5 or 5"; the first
  numeric prefix wins. Fixed by **documenting the behaviour** (CR-001) and pinning it with
  TC-PLAN012 rather than changing semantics late.
- **Evidence:** TC-PLAN012 passes; SRS FR-10 notes the rule.

## PR-002 — Native form validation silently blocks timer creation with value 0 — fixed

- **Found:** 2026-10-05, component testing (TopicManager)
- **Severity:** low
- **Affected:** `components/TopicManager.tsx`, FR-07/FR-12
- **Description:** with `min={1}` on the timer input, clicking submit with `0` was blocked
  by browser constraint validation, so the app-side alert guard could never be reached
  through the UI (only via programmatic submit).
- **Root cause & fix:** intended layered defence — native validation is the primary UX,
  the alert is the programmatic-submit guard. Test coverage adjusted: UI path asserts
  native blocking (`toBeInvalid`, TC-PLAN093); guard covered via `fireEvent.submit`
  (TC-PLAN092).
- **Evidence:** TC-PLAN092, TC-PLAN093 pass.

## PR-003 — Overtime flag could fire repeatedly while topic expired — fixed

- **Found:** 2026-10-05, room-page unit testing (FR-12)
- **Severity:** medium
- **Affected:** `app/room/[inviteCode]/page.tsx`, FR-12
- **Description:** the overtime flagging effect could re-run `updateTopic({is_overtime:
  true})` on every tick without a guard.
- **Root cause & fix:** added `overtimeFlaggedRef` guard keyed by topic id; released when
  the active topic changes and on update failure.
- **Evidence:** TC-PLAN155 ("flags overtime exactly once") passes.

## PR-004 — Duplicate display names only prevented by pre-check (race window) — open (accepted)

- **Found:** 2026-10-05, design review of join flow (FR-03)
- **Severity:** low
- **Affected:** join flow, FR-03
- **Description:** two users joining with the same name at the same instant can both pass
  the pre-check (`getParticipantByRoomAndName`) before either insert lands.
- **Root cause & fix:** accepted for scope (session-based, anonymous rooms); the eventual
  UNIQUE constraint at the database layer is the definitive guard and the insert fails
  gracefully. Future work: add DB constraint + friendlier error mapping.
- **Evidence:** noted in risk R-05/PR follow-up; TC-PLAN144 covers the pre-check path.

## PR-005 — Realtime absence leaves other clients stale until reload — open (by design, E2E scope)

- **Found:** 2026-10-05, E2E planning (FR-17)
- **Severity:** low
- **Affected:** E2E environment only — production has realtime
- **Description:** the E2E PostgREST mock closes realtime websockets, so cross-client UI
  updates cannot be asserted directly.
- **Root cause & fix:** E2E flows refresh state through the acting user's own actions or
  `page.reload()` (mirrors production behaviour on connection loss); the subscription
  contract itself is pinned at unit level (TC-PLAN040–041).
- **Evidence:** TC-PLAN182 (host reloads to pick up the guest vote) passes.

## PR-006 — Votes realtime subscription is not scoped to the room — open

- **Found:** 2026-12-08, code audit while aligning the SRS with the implementation
- **Severity:** medium (correctness of the secrecy claim, not a crash)
- **Affected:** `services/rooms.service.ts` (`subscribeToRoomEvents`, third listener),
  FR-17, FR-26, IF-CO-3, NFR-04
- **Description:** the `postgres_changes` listener for the `votes` table is registered
  without a `filter`, so vote events from **every** room are delivered to every connected
  client, which contradicts the per-room scoping the secrecy requirement assumes. The UI
  ignores foreign events, so no user-visible defect appears, but the payload is present.
- **Root cause & fix:** omission when the listener was written; the fix is
  `filter: \`topic_id=eq.${topicId}\`` (or a room-scoped relation) plus re-pinning
  TC-PLAN040–041. **Not yet fixed** — it changes the subscription contract, so it is
  batched with the CR-009 decisions.
- **Evidence:** recorded as deviation D-02 in SRS §5.1 and as risk R-09; test T3
  (Data Leakage) must be re-run after the fix.

## PR-007 — Duplicate test-case identifiers introduced with the approval-mode suite — fixed

- **Found:** 2026-12-08, traceability check while updating documents 09 and 11
- **Severity:** medium (documentation integrity, no runtime effect)
- **Affected:** `test/unit/app/room-page.test.tsx`, `test/unit/components/AccessControlPanel.test.tsx`,
  the three service/component suites added for FR-22 – FR-27
- **Description:** the 31 new cases were first numbered TC-PLAN159–170 and TC-PLAN200–206,
  which collided with the already registered keep-alive route cases (TC-PLAN159–167) and
  the E2E home cases (TC-PLAN170); a second collision was produced by an in-file
  renumbering script that applied its substitutions sequentially.
- **Root cause & fix:** the next free ID was read from the last number in a single test
  file instead of from the registry (which reported next free = TC-PLAN189). All 31 cases
  were renumbered into the free range **TC-PLAN190 – TC-PLAN220** with a per-file,
  line-ordered rewrite, and the registry was rebuilt with
  `node test/scripts/generate-test-cases.mjs`.
- **Evidence:** duplicate scan over `test/unit` + `test/e2e` returns no repeated ID except
  the pre-existing index lines in `room-invite.test.tsx`; registry total 219 cases,
  next free ID TC-PLAN221; Jest 216/216 and Playwright 15/15 pass.

## PR-008 — Registry gap at TC-PLAN189 — open (accepted)

- **Found:** 2026-12-08, registry regeneration
- **Severity:** low
- **Affected:** `test/TEST-CASES.md`
- **Description:** the generator warns of a gap at TC-PLAN189: the identifier was reserved
  in the 2026-10 baseline but no test carries it.
- **Root cause & fix:** none applied — per the append-only rule the ID stays unused rather
  than being reused, so future readers do not mistake it for a retired case.
- **Evidence:** generator warning "gaps in ID sequence: TC-PLAN189"; noted in document 09 §9.1.

## PR-009 — Database-level secrecy (FR-26) not satisfied by the shipped policies — open

- **Found:** 2026-12-08, audit of `supabase/migrations/001_initial_schema.sql`
- **Severity:** high for claims, low for functionality
- **Affected:** all four tables' policies, FR-26, NFR-04, SDD D1
- **Description:** RLS is enabled but every policy is `USING (true)` / `WITH CHECK (true)`,
  and the client authenticates with the anon key, so a direct REST call can read unrevealed
  vote values. The Day-1 SRS described this as already enforced by the database.
- **Root cause & fix:** the design predates any per-user identity; a genuine data-layer
  guard needs Supabase Auth (which conflicts with the no-login premise) or a server-side
  API tier with a service key. Decision tracked as CR-009(2); meanwhile FR-26 is stated as
  a requirement, D-01 records the gap, and the paper/proposal describe application-layer
  gating.
- **Evidence:** SRS §5.1 D-01; risk R-08; test T3 result pending.

## Resolution log — 2026-12-11

| Ref | Problem | Resolution | Evidence |
| --- | --- | --- | --- |
| PR-006 | The `votes` Realtime binding had no filter, so vote INSERTs (values included) from every room on the project reached each client | Migration `007_add_vote_room_scope.sql` adds `votes.room_id` (backfilled from `topics`, indexed); `subscribeToRoomEvents` now binds `filter: room_id=eq.<roomId>` | TC-PLAN040 (rewritten to require the filter), TC-PLAN232 |
| PR-010 | The board fetched the entire round — including other participants' `vote_value` — before the host revealed it, so the secrecy claim held only on screen | Pre-reveal reads are split into `getVoteFlags` (participant ids only) and `getOwnVote` (the caller's own row); the reveal path reads the full round at the moment the values become public | TC-PLAN230, TC-PLAN231, TC-PLAN233, TC-PLAN234 |
| — | Reclassified, **not** defects | `rooms.is_active` is intentionally never read: the study does not close rooms, sessions simply end with the host, and no document promises expiry. Host notes are visible to all participants by design — the secrecy claim covers scores only, never notes. | SDD v1.3 §9, SRS v1.1 §5 |
