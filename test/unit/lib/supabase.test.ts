import { createClient } from '@supabase/supabase-js'

jest.mock('@supabase/supabase-js')

const mockedCreateClient = jest.mocked(createClient)

const ENV_KEYS = ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'] as const

let savedEnv: Record<string, string | undefined>

const loadSupabaseModule = () => {
  let exported: typeof import('@/lib/supabase') | undefined
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    exported = require('@/lib/supabase')
  })
  return exported!
}

beforeEach(() => {
  savedEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]))
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
  mockedCreateClient.mockReset()
  mockedCreateClient.mockReturnValue({} as any)
})

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) delete process.env[key]
    else process.env[key] = savedEnv[key]
  }
})

describe('lib/supabase', () => {
  it('TC-PLAN032: creates a client from the public env vars with throttled realtime', () => {
    loadSupabaseModule()

    expect(mockedCreateClient).toHaveBeenCalledWith('https://example.supabase.co', 'anon-key', {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  })

  it('TC-PLAN033: exports the created client', () => {
    const client = { from: jest.fn() } as any
    mockedCreateClient.mockReturnValue(client)

    const mod = loadSupabaseModule()

    expect(mod.supabase).toBe(client)
  })

  it('TC-PLAN034: throws a helpful error when the env vars are missing', () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    expect(() => loadSupabaseModule()).toThrow('Missing Supabase environment variables')
    expect(mockedCreateClient).not.toHaveBeenCalled()
  })
})
