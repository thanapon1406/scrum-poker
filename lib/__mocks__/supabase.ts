import { createSupabaseMock, type SupabaseMock } from '@/test/helpers/supabase-mock'

/**
 * Jest manual mock for `@/lib/supabase`.
 *
 * Enable it in a test file with `jest.mock('@/lib/supabase')`, then configure
 * per-table results via `supabaseMock.configure(...)` and assert on the query
 * builders it hands out. Call `supabaseMock.reset()` in `beforeEach` for
 * isolation between tests.
 *
 * Jest keeps the mock registry (used by jest.mock) separate from the module
 * registry (used by plain imports of this file), so this file is evaluated
 * twice. Stash the instance on globalThis so both evaluations share one mock.
 */
const globalForSupabaseMock = globalThis as unknown as { __supabaseMock?: SupabaseMock }
globalForSupabaseMock.__supabaseMock ??= createSupabaseMock()

export const supabaseMock = globalForSupabaseMock.__supabaseMock

export const supabase = supabaseMock.supabase
