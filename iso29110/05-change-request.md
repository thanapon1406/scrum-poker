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
