# Unit Test Design — Room invite-code entry

> Assignment section **2.1 Unit Test Design**.
> Feature under test: **getting a user into a room by invite code** (create a room and
> join an existing room) in Planning Poker Online (`scrum-poker`).
>
> Implemented suite: [`test/unit/app/room-invite.test.tsx`](./unit/app/room-invite.test.tsx)
> (test cases `TC-PLAN183` – `TC-PLAN188`, registered in [`TEST-CASES.md`](./TEST-CASES.md)).

---

## 1. Scope

The selected feature covers the two ways a user enters a session from the home page:

| Path | Behaviour |
| --- | --- |
| **Create** | Generate an invite code, persist a new room via `rooms.service.createRoom`, redirect to `/room/<code>`. Error → banner, stay on page. |
| **Join** | Validate and upper-case the typed code, navigate to `/room/<CODE>` without a server round-trip. |

### Units / interactions involved

| Unit | Kind | Responsibility |
| --- | --- | --- |
| `generateInviteCode()` (`lib/utils.ts`) | pure helper | Produces the room code (unambiguous uppercase alphabet). |
| `createRoom()` (`services/rooms.service.ts`) | data-access | Inserts the room row into Supabase. |
| `HomePage` (`app/page.tsx`) | UI + orchestration | Wires the two actions, busy/error state, redirects via `next/navigation`. |

The suite exercises the feature at the **page/unit level**, treating the helper and the
service as collaborators (replaced with test doubles), which is the standard unit-test
granularity for a client-side orchestration component.

---

## 2. Test design

| ID | Category (§2.3) | Unit / interaction | Test double | Input | Expected result (oracle) |
| --- | --- | --- | --- | --- | --- |
| `TC-PLAN183` | 2.3.1 Success (happy path) | `HomePage` + `createRoom` | mock service (default) | click **Create Room** | `createRoom` called once; `router.push('/room/<persisted code>')` — the redirect target equals the persisted code. |
| `TC-PLAN184` | 2.3.2 Alternative / failure | `HomePage` error branch | mocked rejection/error | `createRoom` fails | Error banner `Failed to create room. Please try again.`; **no** navigation; button re-enabled for retry. |
| `TC-PLAN185` | 2.3.3 Stub | `HomePage` ← `generateInviteCode` | **stub** (canned return, no logic) | stub returns `FIXED123` | `createRoom('FIXED123')`; redirect to `/room/FIXED123`. |
| `TC-PLAN186` | 2.3.4 Spy | `HomePage` → `console.error` | **spy** on a real collaborator | `createRoom` rejects | `console.error` observed with `'Error creating room:'` and the `Error`. |
| `TC-PLAN187` | 2.3.5 Mock | `HomePage` → `rooms.service` | **mock** with call expectations | generated code `MOCKCODE` | `createRoom` called **exactly once** with `'MOCKCODE'` (behaviour verification). |
| `TC-PLAN188` | 2.3.6 Faker | `HomePage` join flow | none (real code) | `faker.string.alpha({length:8, casing:'upper'})`, typed lower-case | input upper-cased; `router.push('/room/<RANDOM>')` — dynamic data, deterministic assertion. |

### Design rationale

- **Equivalence partitioning** — create vs join are the two input classes; success vs
  error are the two outcome classes. `TC-PLAN183`/`188` cover the valid classes,
  `TC-PLAN184` the invalid/error class.
- **Boundary / normalization** — `TC-PLAN188` deliberately supplies lower-case faker data
  to pin the upper-casing contract at the boundary between user input and the router.
- **Test-double selection follows the interaction's purpose** (§2.3):
  - a **stub** answers a *query* ("what code?") with a canned value;
  - a **mock** verifies a *command* ("persist this code") with call expectations;
  - a **spy** observes a *side effect* (logging) on a real object without replacing it.
- **Isolation** — every test renders a fresh `HomePage`, resets the service mock and the
  router spy in `beforeEach`, and restores spies in `afterEach`; no shared mutable state.
- **Determinism** — the generator is stubbed for the create-path tests; the only
  non-deterministic data (Faker) lives in a single test where its value is asserted back.

---

## 3. Test data

| Source | Used by | Note |
| --- | --- | --- |
| `aRoom()` factory (`test/helpers/factories.ts`) | all | Resolved value of the mocked `createRoom`. |
| Canned string literals (`FIXED123`, `MOCKCODE`, `STUBCODE`) | 185, 187 | Stub outputs. |
| `@faker-js/faker` v8 | 188 | Dynamically generated invite code. |

Faker is pinned to **v8.4.1** on purpose: v9+ ships ESM-only, which `next/jest` cannot
transform (the same reason `nanoid` is shimmed in `jest.config.js`).

---

## 4. Execution

```bash
npx jest test/unit/app/room-invite.test.tsx   # the 6 assignment cases
npm test                                       # whole unit suite (185 tests)
npm run type-check && npm run lint             # static gates
```

**Result:** 6/6 green; full unit suite 18 suites / 185 tests green;
`type-check` and `lint` clean. Registry `test/TEST-CASES.md` regenerated
(`TC-PLAN001` – `TC-PLAN188`).
