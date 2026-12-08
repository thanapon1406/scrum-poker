# Change Request Log

> ISO/IEC 29110 PM — Execution & Control work product. Any change affecting scope,
> requirements, design baselines, or schedule is recorded here and reflected in the
> affected documents (SRS/SDD/plan) before implementation.

## Template

```markdown
## CR-### — [title] — [status: proposed | approved | rejected | done]

- **Raised by / date:** [who, YYYY-MM-DD]
- **Origin:** [advisor feedback | defect (PR-###) | own realization]
- **Change:** [what changes — requirements? design? schedule?]
- **Impact:** [effort, affected documents & test cases (TC-PLAN###), schedule]
- **Decision:** [approved/rejected by whom, date]
```

---

## CR-001 — Adopt mode (most frequent vote) instead of arithmetic mean for the final result — done

- **Raised by / date:** student, during implementation of reveal logic
- **Origin:** own realization — planning-poker convention is consensus around the most
  common card, not a mathematical average
- **Change:** `calculateAverage` (lib/utils) computes the **mode** of numeric votes;
  ties are joined with " or " sorted numerically; persisted as `average_score`
- **Impact:** lib/utils + reveal flow + results rendering; covered by TC-PLAN006–017,
  TC-PLAN106–107, TC-PLAN151; no schedule impact
- **Decision:** accepted (consistent with planning-poker practice); documented in SRS FR-10

---

## CR-002 — Add observer mode — done

- **Raised by / date:** student, pre-proposal scope refinement
- **Origin:** stakeholder need — managers/stakeholders watch without voting
- **Change:** join screen gains "Join as Observer"; observer gets a synthetic session
  (no database row), sees all information, cannot vote or manage topics
- **Impact:** room page + components; covered by TC-PLAN084, TC-PLAN146, TC-PLAN177
- **Decision:** approved — SRS FR-06, SDD §5.3

---

## CR-003 — Session summary export (copy text + print + copy-as-image) — done

- **Raised by / date:** student
- **Origin:** advisor feedback proposal review — sessions need a tangible artifact for
  meeting minutes
- **Change:** host-only session summary modal (revealed topics, results, durations,
  votes) with copy-to-clipboard, print, and per-results PNG capture
- **Impact:** SessionSummary/ResultsPanel; covered by TC-PLAN029–030, 121–122, 129–131,
  157; +1 week effort absorbed within M7
- **Decision:** approved — SRS FR-14/15/16, SDD §5.5–5.6

---

## CR-004 — Add Host-Approval Join mode to Feature 1 — done

- **Raised by / date:** student, proposal revision round (advisor feedback on screening
  participants in sensitive sessions); scope committed in proposal v.3.4 §7.1 and §8.1.2
- **Origin:** advisor feedback + own realization that a bare invite link cannot screen
  entrants, which was half of pain point P3
- **Change:** `rooms.require_approval` and `participants.status`
  (`pending` / `approved` / `rejected`) added by migration
  `006_add_host_approval.sql`; new requirements FR-22 – FR-25; host-side Room Access
  panel (`components/AccessControlPanel.tsx`); waiting and declined screens on the
  applicant side; observer joining disabled while the mode is on (an observer has no row
  to approve); `countParticipantsByRoomId` now counts approved members only so a waiting
  row cannot claim the host role
- **Impact:** migration 006 (must be applied before the feature is used),
  `services/participants.service.ts`, `services/rooms.service.ts`,
  `app/room/[inviteCode]/page.tsx`, `app/page.tsx`; new test cases TC-PLAN190 – TC-PLAN201
  (page flows), TC-PLAN202 – TC-PLAN208 (panel), TC-PLAN210 – TC-PLAN212 (rooms service),
  TC-PLAN213 – TC-PLAN220 (participants service); docs 07, 08, 09, 10, 11, 12
- **Decision:** approved — implemented 2026-12-08, verified by the developer's manual
  two-browser test and by the automated cases above; the formal T6 (Pending Participant
  Test) run is scheduled with the rest of the technical test suite

---

## CR-005 — State security requirements as observable outcomes, not as implemented
## mechanisms — approved

- **Raised by / date:** student, 2026-12-08, code audit against the Day-1 baseline
- **Origin:** own realization (audit of `supabase/migrations/001_initial_schema.sql` and
  `services/*.ts`) — the Day-1 SRS promised `HTTP 403 Forbidden` from a back-end guard and
  asserted that vote secrecy was already enforced by RLS policies, while the shipped
  policies are permissive (`USING (true)`) and the client uses the project anon key
- **Change:** privileged-command authorization is specified as **rejection with unchanged
  room state** (FR-27) instead of a status code; database-level secrecy becomes a
  requirement (FR-26) whose current status is recorded as deviation **D-01** in SRS §5.1;
  proposal v.3.4 was softened in the same way so the three artefacts agree
- **Impact:** SRS §1.3, §2.1, FR-26/27, NFR-04; SDD §5.6; document 11 wording; the paper's
  Section II-D and VII; no code change implied by this CR alone
- **Decision:** approved — honesty of claims takes precedence over the original wording;
  tightening the policies remains a separate decision (CR-009)

---

## CR-006 — Remove direct Jira/Trello integration from the claimed scope — done

- **Raised by / date:** advisor feedback on proposal ("ไม่ได้เชื่อมกับ jira โดยตรง"),
  recorded 2026-12-08
- **Origin:** advisor feedback
- **Change:** every statement implying a live connection to project-management tools is
  replaced by "results are exported and re-entered manually"; the absence of integration
  is documented as the deliberate trade that keeps the product registration-free
  (SRS §1.2 out of scope, §2.4 constraints)
- **Impact:** SRS, user document §4/§7, paper Section VII item 1, proposal §7.2/§8.2.5;
  no code change
- **Decision:** approved

---

## CR-007 — Reserve FR-21 and start new identifiers at FR-22 — proposed

- **Raised by / date:** student, 2026-12-08, while reconciling the two SRS copies
- **Origin:** own realization — document 06 (Risk Register R-01) cites **FR-21** for the
  keep-alive cron, while documents 07 and 11 register that requirement as **FR-20**
- **Change:** FR-21 is left unused (never renumber a published ID); the new requirements
  take FR-22 onward; document 06 should be corrected to cite FR-20
- **Impact:** documents 06, 07, 11; no code or test impact
- **Decision:** awaiting advisor confirmation; the correction to document 06 is applied in
  this revision round

---

## CR-008 — Extend non-functional requirements to the proposal's evaluation criteria — done

- **Raised by / date:** student, 2026-12-08, aligning with proposal v.3.4 Table 3
- **Origin:** advisor feedback (request for usability items and clearer criteria) + own
  realization that the Day-1 NFR list could not measure dimensions D5 and D6
- **Change:** NFR-09 (satisfaction mean ≥ 4.00 **and** S.D. ≤ 1.00 per aspect), NFR-10
  (perceived independence, five items, with IOC and Cronbach's α), NFR-11 (SUS ≥ 80),
  NFR-12 (request-to-approval latency reported separately from time-to-join), NFR-13
  (personal-data protection, IRB gate, 30-day deletion)
- **Impact:** SRS §3.3 and §4; document 11 rows; the paper's Section IV; measurement
  instruments are external to the repository (ethics package)
- **Decision:** approved

---

## CR-009 — Open decisions carried into the next revision — proposed

- **Raised by / date:** student, 2026-12-08
- **Origin:** own realization during the SRS/Paper reconciliation
- **Change:** three questions are deliberately left unanswered until the advisor decides:
  (1) which card deck the study uses — proposal text says Fibonacci story points while
  FR-08 and the build use the 14-card hours deck; (2) whether to tighten RLS (which needs a
  per-user identity and would change the no-login premise) or to describe concealment as
  application-layer gating everywhere; (3) whether to add the missing `room_id` filter to
  the votes subscription (SRS deviation D-02), which is a one-line change that affects the
  realtime contract tests TC-PLAN040–041
- **Impact:** SRS FR-08/FR-26/IF-CO-3, the paper's abstract and Section VII, proposal
  §7.1, documents 08/09/11
- **Decision:** **awaiting advisor decision — do not submit any of the three artefacts
  while they disagree**
