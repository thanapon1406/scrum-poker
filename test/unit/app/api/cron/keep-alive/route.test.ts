/**
 * @jest-environment node
 */
import { GET } from '@/app/api/cron/keep-alive/route'
import { supabaseMock } from '@/lib/__mocks__/supabase'
import { aRoom } from '@/test/helpers/factories'

jest.mock('@/lib/supabase')

const SECRET = 'cron-secret-token'

const makeRequest = (headers: Record<string, string> = {}) =>
  new Request('http://localhost:3000/api/cron/keep-alive', { headers })

let savedEnv: Record<string, string | undefined>

const setEnv = (key: string, value: string | undefined) => {
  if (value === undefined) delete process.env[key]
  else process.env[key] = value
}

beforeEach(() => {
  supabaseMock.reset()
  savedEnv = {
    CRON_SECRET: process.env.CRON_SECRET,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  }
  process.env.CRON_SECRET = SECRET
  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co'
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon-key'
})

afterEach(() => {
  setEnv('CRON_SECRET', savedEnv.CRON_SECRET)
  setEnv('NEXT_PUBLIC_SUPABASE_URL', savedEnv.NEXT_PUBLIC_SUPABASE_URL)
  setEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', savedEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  jest.restoreAllMocks()
})

describe('GET /api/cron/keep-alive', () => {
  describe('authorization', () => {
    it('TC-PLAN159: rejects requests without an authorization header', async () => {
      const response = await GET(makeRequest())

      expect(response.status).toBe(401)
      expect(await response.json()).toEqual({ ok: false, error: 'unauthorized' })
    })

    it('TC-PLAN160: rejects non-bearer authorization schemes', async () => {
      const response = await GET(makeRequest({ authorization: `Basic ${SECRET}` }))

      expect(response.status).toBe(401)
    })

    it('TC-PLAN161: rejects a wrong bearer token', async () => {
      const response = await GET(makeRequest({ authorization: 'Bearer wrong-token' }))

      expect(response.status).toBe(401)
    })

    it('TC-PLAN162: rejects a token of a different length (timing-safe comparison)', async () => {
      const response = await GET(makeRequest({ authorization: 'Bearer short' }))

      expect(response.status).toBe(401)
    })

    it('TC-PLAN163: rejects everything when CRON_SECRET is not configured', async () => {
      delete process.env.CRON_SECRET

      const response = await GET(makeRequest({ authorization: `Bearer ${SECRET}` }))

      expect(response.status).toBe(401)
    })
  })

  describe('health report', () => {
    it('TC-PLAN164: returns row counts, the latest room and realtime reachability', async () => {
      jest.spyOn(global, 'fetch').mockResolvedValue(new Response(null, { status: 200 }))
      const room = aRoom()
      supabaseMock.configure({
        rooms: {
          data: { invite_code: room.invite_code, created_at: room.created_at },
          error: null,
          count: 3,
        },
        participants: { data: null, error: null, count: 5 },
        topics: { data: null, error: null, count: 2 },
        votes: { data: null, error: null, count: 8 },
      })

      const response = await GET(makeRequest({ authorization: `Bearer ${SECRET}` }))

      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('no-store, max-age=0')
      const body = await response.json()
      expect(body.ok).toBe(true)
      expect(body.tables).toEqual({ rooms: 3, participants: 5, topics: 2, votes: 8 })
      expect(body.latestRoom).toEqual({
        inviteCode: room.invite_code,
        createdAt: room.created_at,
      })
      expect(body.realtime).toMatchObject({ reachable: true, status: 200 })
      expect(body.durationMs).toEqual(expect.any(Number))
      expect(global.fetch).toHaveBeenCalledWith(
        'https://example.supabase.co/realtime/v1/websocket',
        expect.objectContaining({
          headers: { apikey: 'anon-key', Authorization: 'Bearer anon-key' },
        }),
      )
    })

    it('TC-PLAN165: reports realtime as unreachable when the fetch fails', async () => {
      jest.spyOn(global, 'fetch').mockRejectedValue(new Error('connection refused'))
      supabaseMock.configure({ rooms: { data: null, error: null, count: 0 } })

      const response = await GET(makeRequest({ authorization: `Bearer ${SECRET}` }))

      const body = await response.json()
      expect(body.ok).toBe(true)
      expect(body.realtime).toEqual({ reachable: false, status: null, durationMs: expect.any(Number) })
    })

    it('TC-PLAN166: reports realtime as unreachable when the env vars are missing', async () => {
      const fetchSpy = jest.spyOn(global, 'fetch')
      delete process.env.NEXT_PUBLIC_SUPABASE_URL

      const response = await GET(makeRequest({ authorization: `Bearer ${SECRET}` }))

      const body = await response.json()
      expect(body.realtime).toEqual({ reachable: false, status: null, durationMs: 0 })
      expect(fetchSpy).not.toHaveBeenCalled()
    })

    it('TC-PLAN167: returns 500 with the failing table when a query errors', async () => {
      supabaseMock.configure({ rooms: { data: null, error: { message: 'connection error' } } })

      const response = await GET(makeRequest({ authorization: `Bearer ${SECRET}` }))

      expect(response.status).toBe(500)
      expect(await response.json()).toEqual({
        ok: false,
        error: 'count rooms: connection error',
        durationMs: expect.any(Number),
      })
    })
  })
})
