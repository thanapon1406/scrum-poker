/**
 * Reusable mock for the supabase-js client.
 *
 * Every service in this app talks to supabase through the same fluent query
 * builder (`from().select().eq().order()...`), so instead of mocking each
 * service call site we mock one chainable builder and assert on the calls it
 * received. The builder is also "thenable" (it implements `then`) because some
 * queries are awaited directly without `.single()`.
 *
 * Usage:
 *   const mock = createSupabaseMock({ rooms: { data: aRoom(), error: null } })
 *   await getRoomByInviteCode('ABC123')
 *   expect(mock.builderFor('rooms').eq).toHaveBeenCalledWith('invite_code', 'ABC123')
 */

export interface QueryResult<T = any> {
  data: T | null
  error: any
  count?: number | null
}

export type SupabaseMockConfig = Record<string, QueryResult>

const CHAIN_METHODS = [
  'select',
  'insert',
  'update',
  'upsert',
  'delete',
  'eq',
  'neq',
  'order',
  'limit',
  'range',
] as const

export function createQueryBuilder(result: QueryResult) {
  const builder: Record<string, any> = {}

  for (const method of CHAIN_METHODS) {
    builder[method] = jest.fn(() => builder)
  }

  builder.single = jest.fn(() => Promise.resolve(result))
  builder.maybeSingle = jest.fn(() => Promise.resolve(result))

  // PostgrestBuilder is thenable — make `await supabase.from(...).select()` work
  builder.then = (onFulfilled: any, onRejected: any) =>
    Promise.resolve(result).then(onFulfilled, onRejected)
  builder.catch = (onRejected: any) => Promise.resolve(result).catch(onRejected)
  builder.finally = (onFinally: any) => Promise.resolve(result).finally(onFinally)

  return builder
}

export type QueryBuilderMock = ReturnType<typeof createQueryBuilder>

export function createSupabaseMock(config: SupabaseMockConfig = {}) {
  const tableConfig: SupabaseMockConfig = { ...config }
  const builders: Record<string, QueryBuilderMock> = {}

  const from = jest.fn((table: string) => {
    if (!builders[table]) {
      builders[table] = createQueryBuilder(tableConfig[table] ?? { data: [], error: null })
    }
    return builders[table]
  })

  const channel = jest.fn(() => {
    const ch: Record<string, any> = {}
    ch.on = jest.fn(() => ch)
    ch.subscribe = jest.fn(() => ch)
    return ch
  })

  const supabase = {
    from,
    channel,
    removeChannel: jest.fn(),
  }

  return {
    supabase,
    from,
    channel,
    builders,
    /** Triggers lazy creation if needed and returns the builder for a table. */
    builderFor: (table: string): QueryBuilderMock => {
      from(table)
      return builders[table]
    },
    /** Point specific tables at canned results (merges over current config). */
    configure(next: SupabaseMockConfig) {
      Object.assign(tableConfig, next)
    },
    reset() {
      Object.keys(builders).forEach((table) => delete builders[table])
      Object.keys(tableConfig).forEach((key) => delete tableConfig[key])
      from.mockClear()
      channel.mockClear()
      supabase.removeChannel.mockClear()
    },
  }
}

export type SupabaseMock = ReturnType<typeof createSupabaseMock>
