# Code Comparison — before vs. after V&V

> Assignment section **2.2 Code Comparison (Bonus)**.
> Two branches hold the two codebases; this document details what stayed the same, what
> changed, and the rationale behind each change.

---

## 1. The two branches

| Branch | Base commit | Meaning |
| --- | --- | --- |
| `backend/original` | `e212641` *"Initial commit"* | the original app as submitted for the Backend course. |
| `vv/improved` | `613342e` (current `main`) | the same app after the Verification & Validation work: correctness fixes, a testable architecture, and a full automated test suite. |

Both branches were created without touching history:

```bash
git branch backend/original e212641     # original submission
git branch vv/improved     HEAD         # post-V&V codebase
```

### Reproducing the comparison

```bash
# whole-codebase summary
git diff --stat backend/original vv/improved

# the feature used in assignment 2.3 (room invite code)
git diff backend/original vv/improved -- app/page.tsx lib/utils.ts

# the architectural change (inline Supabase → service layer)
git diff backend/original vv/improved -- app/room/'[inviteCode]'/page.tsx services/
```

Reference points used below:

| Change | Commit |
| --- | --- |
| Extract Supabase access into `services/*.service.ts` | `fc35023` |
| Uppercase-normalise invite codes | `fe1e2df` |
| Voting result: average → mode with tie handling | `3477a40` |
| Determine host status from the DB participant count | `be4e2b1` |
| New story-point deck + `getVoteCardColor` bands | `12075dd`, `3477a40` |
| Discussion timer, overtime, `formatDuration` | `f9cb085`, `c655ba8` |
| Observer mode, session summary, host notes, name editing | `a3364d4`, `cdbd0b0`, `3b6cbe2`, `a772cd2` |
| Cron keep-alive endpoint + auth | `613342e` |

---

## 2. What remains the same

- **Product & stack** — Next.js 14 (App Router, client components), React 18,
  TypeScript, Tailwind, Supabase (Postgres + Realtime). No framework migration.
- **Domain model & DB schema** — `rooms`, `participants`, `topics`, `votes` and the
  initial migration `001_initial_schema.sql` are unchanged in structure; later migrations
  are purely additive.
- **Realtime channel contract** — `subscribeToRoomEvents` still listens to
  `participants`, `topics`, `votes` on `room:<id>` with the same filters (now centralised).
- **Pure formatting helpers** — `formatDate`, `formatRelativeTime`, `copyToClipboard`
  are byte-for-byte identical.
- **Room entry UX** — the home page layout, the create/join actions and the redirect to
  `/room/<code>` behave the same for the user.

---

## 3. What changed, and why

### 3.1 Correctness fixes (V&V findings)

| # | Original (`backend/original`) | Improved (`vv/improved`) | Rationale |
| --- | --- | --- | --- |
| 1 | `calculateAverage` returned the **arithmetic mean** of integer-only votes (`/^\d+$/`), so `1/2`, `3.5`, `21`… were silently dropped and results like `6.33` were shown. | Returns the **mode** (most frequent card) and reports ties as `"3.5 or 8"`; treats `1/2` as `0.5`. | Planning poker sizes are a **fixed, non-linear deck**; a mean of 2, 3 and 100 is meaningless. The mode is the agreed team estimate. Verified by `TC-PLAN006`–`TC-PLAN017`. |
| 2 | `generateInviteCode` used a **mixed-case** alphabet (`…abc…`), so codes were case-sensitive and error-prone to read. | **Uppercase-only**, unambiguous alphabet (no `0/O/I/l`). | One canonical code form removes join failures caused by case; verified by `TC-PLAN002`–`TC-PLAN005`. |
| 3 | Join pushed `joinCode.trim()` verbatim. | Pushes `joinCode.trim().toUpperCase()`. | Pairs with fix #2 so a hand-typed code always matches the stored one; verified by `TC-PLAN135`, `TC-PLAN188`. |
| 4 | `getVoteCardColor` cut-offs were `≤3` blue, `≤8` yellow (tuned for the old 1–3–5–8 deck). | New bands (`≤2` blue, `≤5` cyan, `≤10.5` yellow) for the Fibonacci/`17.5` deck. | Colour must match the card that was actually played; verified by `TC-PLAN001`. |
| 5 | Host status derived from client state, which could be stale after a refresh. | Host status queried from the **DB participant count** (`countParticipantsByRoomId`). | Prevents a non-first participant being treated as host; verified in the room page tests. |

### 3.2 Architecture (testability)

| Original | Improved | Rationale |
| --- | --- | --- |
| Home page and the 510-line room page called `supabase.from(...)` **inline** (16 direct calls in the room page). | All access moved behind `services/rooms|participants|topics|votes.service.ts`; the room page now contains **0** direct Supabase calls. | Separates policy (UI/orchestration) from the PostgREST query contract, so units can be tested against a small query-builder mock instead of the browser + network. This is what makes assignment 2.3 possible. |
| No test tooling: `package.json` had only `dev/build/start/lint/type-check`. | Adds Jest + React Testing Library + Playwright, `jest.config.js`, `test/**`, and `npm test` / `test:e2e` / `test:coverage` scripts. | V&V requires executable verification; the regression net is the main deliverable of the V&V pass. |
| No environment validation on the Supabase client. | `lib/supabase.ts` throws a helpful error when `NEXT_PUBLIC_SUPABASE_*` is missing. | Fails fast with an actionable message instead of an opaque runtime error; verified by `TC-PLAN032`–`TC-PLAN034`. |

### 3.3 Scope added after the original submission (additive features)

These are new user-facing features rather than refactors; the comparison lists them so the
diff is not mistaken for churn: **observer mode**, **session summary (print/copy)**,
**host notes**, **participant name editing**, **topic deletion**, **discussion timer +
overtime flag**, **cron keep-alive endpoint with timing-safe auth**, **Realtime
publication + public API grants** (`migrations/002…005`), and a **React Server Components
CVE patch**.

---

## 4. Feature-level comparison — room invite code (assignment 2.3 focus)

**`app/page.tsx` — create room**

```diff
- import { supabase } from '@/lib/supabase'
+ import { createRoom } from '@/services/rooms.service'

- const { data, error } = await supabase
-   .from('rooms')
-   .insert({ invite_code: inviteCode })
-   .select()
-   .single()
+ const { data, error } = await createRoom(inviteCode)
```

**`lib/utils.ts` — code generation**

```diff
- const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz'
+ const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZ'
```

**Result:** the feature is now verifiable in isolation. `backend/original` could only be
tested through the UI against a live Supabase; `vv/improved` is covered by
`TC-PLAN183`–`TC-PLAN188` using a **stub** (code generator), a **mock** (service), a
**spy** (console), factories and Faker — see [`UNIT-TEST-DESIGN.md`](./UNIT-TEST-DESIGN.md).

---

## 5. Impact of the V&V changes

| Metric | `backend/original` | `vv/improved` |
| --- | --- | --- |
| Automated test cases | 0 | 188 unit + 15 E2E |
| Direct Supabase calls in `app/room/[inviteCode]/page.tsx` | 16 | 0 |
| Test scripts in `package.json` | 0 | 6 |
| Result calculation | mean of integers | mode with tie handling |
| Invite codes | mixed case | canonical uppercase |

**Conclusion.** The original code worked for the happy path but was hard to verify: the
business logic (result calculation, invite codes) and the data access were entangled with
the UI, and there was no way to regression-test any of it. The V&V pass separated the
concerns into pure helpers and services, fixed the two correctness defects that the new
tests exposed (result algorithm, invite-code casing), and wrapped the whole app in an
automated suite — so the same behaviours are now checked on every change instead of by
manual clicking.
