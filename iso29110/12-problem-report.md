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
