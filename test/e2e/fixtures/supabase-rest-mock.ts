import type { Route } from '@playwright/test'

/**
 * In-memory PostgREST mock for E2E tests.
 *
 * The app talks to Supabase through supabase-js, which issues plain REST calls
 * (`/rest/v1/<table>?select=...&column=eq.value`). Instead of standing up a
 * real database, this class intercepts those requests in the browser context
 * and serves them from in-memory tables — giving full end-to-end coverage of
 * the React app without any external service. Realtime websockets are blocked
 * by the fixture; flows are refreshed through reloads/own actions.
 *
 * Supported: GET (filters, order, limit, embeds, single/maybeSingle via the
 * object+json Accept header), POST (insert with DB-like defaults), PATCH,
 * DELETE and HEAD row counting.
 */

type TableName = 'rooms' | 'participants' | 'topics' | 'votes'

interface Row {
  id: string
  [key: string]: unknown
}

interface Filter {
  column: string
  op: string
  value: string
}

interface SelectPart {
  name: string
  alias?: string
  /** Raw select text of a nested embed, e.g. `vote_value, participant:participants(display_name)` */
  raw?: string
}

const RESERVED_PARAMS = new Set(['select', 'order', 'limit', 'offset', 'count', 'on_conflict', 'apikey'])

const PGRST116 = {
  code: 'PGRST116',
  message: 'JSON object requested, multiple (or no) rows returned',
  hint: null,
}

const uuid = () => crypto.randomUUID()
const nowIso = () => new Date().toISOString()

const withDefaults = (table: TableName, row: Partial<Row> = {}): Row => {
  switch (table) {
    case 'rooms':
      return { id: uuid(), is_active: true, require_approval: false, created_at: nowIso(), updated_at: nowIso(), ...row }
    case 'participants':
      return { id: uuid(), is_host: false, status: 'approved', joined_at: nowIso(), last_seen_at: nowIso(), ...row }
    case 'topics':
      return {
        id: uuid(),
        description: null,
        is_active: false,
        is_revealed: false,
        is_overtime: false,
        average_score: null,
        timer_enabled: false,
        timer_seconds: null,
        discussion_started_at: null,
        completed_at: null,
        discussion_duration_seconds: null,
        created_at: nowIso(),
        ...row,
      }
    case 'votes':
      return { id: uuid(), room_id: null, created_at: nowIso(), updated_at: nowIso(), ...row }
  }
}

const parseSelect = (select: string): SelectPart[] => {
  const parts: SelectPart[] = []
  let i = 0

  while (i < select.length) {
    const char = select[i]
    if (char === ')') {
      i++
      break
    }
    let name = ''
    while (i < select.length && !'(),'.includes(select[i])) {
      name += select[i++]
    }
    name = name.trim()
    if (select[i] === '(') {
      i++
      // capture the raw inner select text; projectRow re-parses it recursively
      const innerStart = i
      let nesting = 1
      while (i < select.length && nesting > 0) {
        if (select[i] === '(') nesting++
        if (select[i] === ')') nesting--
        if (nesting > 0) i++
      }
      const raw = select.slice(innerStart, i)
      i++ // consume ')'
      const [alias, table] = name.includes(':') ? name.split(':').map((s) => s.trim()) : [name, name]
      parts.push({ name: table, alias, raw })
    } else if (name) {
      parts.push({ name })
    }
    if (select[i] === ',') i++
  }

  return parts
}

const parseFilters = (params: URLSearchParams): Filter[] => {
  const filters: Filter[] = []
  for (const [column, raw] of params.entries()) {
    if (RESERVED_PARAMS.has(column)) continue
    const dot = raw.indexOf('.')
    if (dot === -1) continue
    filters.push({ column, op: raw.slice(0, dot), value: raw.slice(dot + 1) })
  }
  return filters
}

const applyFilters = (rows: Row[], filters: Filter[]): Row[] =>
  rows.filter((row) =>
    filters.every(({ column, op, value }) => {
      const cell = row[column]
      switch (op) {
        case 'eq':
          return String(cell) === value
        case 'neq':
          return String(cell) !== value
        case 'is':
          return value === 'null' ? cell === null : String(cell) === value
        default:
          throw new Error(`SupabaseRestMock: unsupported filter operator "${op}"`)
      }
    }),
  )

const applyOrder = (rows: Row[], order: string | null): Row[] => {
  if (!order) return rows
  const [column, direction = 'asc'] = order.split('.')
  return [...rows].sort((a, b) => {
    const av = a[column]
    const bv = b[column]
    const cmp = av === bv ? 0 : (av ?? '') > (bv ?? '') ? 1 : -1
    return direction === 'desc' ? -cmp : cmp
  })
}

const projectRow = (table: TableName, row: Row, select: string, tables: Record<TableName, Row[]>): Row => {
  const parts = parseSelect(select)
  const hasStar = parts.some((p) => p.name === '*')
  const embeds = parts.filter((p) => p.raw !== undefined)
  const explicitFields = parts.filter((p) => p.raw === undefined && p.name !== '*')

  if (parts.length === 0) return row

  let out: Row = { ...row }
  if (!hasStar) {
    out = { id: row.id }
  }
  for (const field of explicitFields) {
    if (row[field.name] !== undefined) out[field.name] = row[field.name]
  }

  for (const embed of embeds) {
    const childTable = embed.name as TableName
    const childRows = tables[childTable]
    if (!childRows) continue
    const fkName = `${embed.alias ?? embed.name}_id`
    if (row[fkName] !== undefined) {
      // to-one embed, e.g. `participant:participants(*)` on votes
      const target = childRows.find((r) => r.id === row[fkName])
      out[embed.alias ?? embed.name] = target
        ? projectRow(childTable, target, embed.raw!, tables)
        : null
    } else {
      // to-many embed, e.g. `votes(...)` on topics
      const fkColumn = `${table.replace(/s$/, '')}_id`
      out[embed.alias ?? embed.name] = childRows
        .filter((r) => r[fkColumn] === row.id)
        .map((r) => projectRow(childTable, r, embed.raw!, tables))
    }
  }

  return out
}

const fulfillJson = (route: Route, data: unknown, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(data),
  })

export class SupabaseRestMock {
  tables: Record<TableName, Row[]> = {
    rooms: [],
    participants: [],
    topics: [],
    votes: [],
  }

  reset() {
    this.tables = { rooms: [], participants: [], topics: [], votes: [] }
  }

  async handle(route: Route) {
    try {
      await this.dispatch(route)
    } catch (error) {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: `SupabaseRestMock: ${error}` }),
      })
    }
  }

  private async dispatch(route: Route) {
    const request = route.request()
    const url = new URL(request.url())
    const table = url.pathname.split('/').filter(Boolean).pop() as TableName
    if (!this.tables[table]) {
      await route.fulfill({ status: 404, body: `unknown table: ${table}` })
      return
    }

    const method = request.method()
    const params = url.searchParams
    const filters = parseFilters(params)
    const select = params.get('select') ?? '*'
    const acceptObject = (request.headers()['accept'] ?? '').includes('vnd.pgrst.object+json')
    const returnRepresentation = (request.headers()['prefer'] ?? '').includes('return=representation')

    if (method === 'GET' || method === 'HEAD') {
      let rows = applyFilters(this.tables[table], filters)
      rows = applyOrder(rows, params.get('order'))
      const limit = params.get('limit')
      if (limit) rows = rows.slice(0, Number(limit))
      rows = rows.map((r) => projectRow(table, r, select, this.tables))

      if (method === 'HEAD') {
        await route.fulfill({
          status: 200,
          headers: { 'content-range': `0-${Math.max(rows.length - 1, 0)}/${rows.length}` },
        })
        return
      }
      if (acceptObject) {
        if (rows.length !== 1) {
          await fulfillJson(route, { ...PGRST116, details: `Results contain ${rows.length} rows` }, 406)
          return
        }
        await fulfillJson(route, rows[0])
        return
      }
      await fulfillJson(route, rows)
      return
    }

    if (method === 'POST') {
      const body = JSON.parse(request.postData() ?? '[]')
      const inserted = (Array.isArray(body) ? body : [body]).map((row) => withDefaults(table, row))
      this.tables[table].push(...inserted)
      if (returnRepresentation) {
        const rows = inserted.map((r) => projectRow(table, r, select, this.tables))
        if (acceptObject) {
          await fulfillJson(route, rows[0] ?? null)
          return
        }
        await fulfillJson(route, rows, 201)
        return
      }
      await route.fulfill({ status: 201 })
      return
    }

    if (method === 'PATCH') {
      const patch = JSON.parse(request.postData() ?? '{}')
      const targets = applyFilters(this.tables[table], filters)
      targets.forEach((row) => Object.assign(row, patch))
      if (returnRepresentation) {
        const rows = targets.map((r) => projectRow(table, r, select, this.tables))
        if (acceptObject) {
          await fulfillJson(route, rows[0] ?? null)
          return
        }
        await fulfillJson(route, rows)
        return
      }
      await route.fulfill({ status: 204 })
      return
    }

    if (method === 'DELETE') {
      const targets = new Set(applyFilters(this.tables[table], filters))
      this.tables[table] = this.tables[table].filter((row) => !targets.has(row))
      await route.fulfill({ status: 204 })
      return
    }

    await route.fulfill({ status: 405, body: `method not supported: ${method}` })
  }

  // ---- Seeding helpers -------------------------------------------------

  seedRoom(inviteCode: string, overrides: Partial<Row> = {}): Row {
    const room = withDefaults('rooms', { invite_code: inviteCode.toUpperCase(), ...overrides })
    this.tables.rooms.push(room)
    return room
  }

  seedParticipant(roomId: string, displayName: string, isHost = false): Row {
    const participant = withDefaults('participants', {
      room_id: roomId,
      display_name: displayName,
      is_host: isHost,
    })
    this.tables.participants.push(participant)
    return participant
  }

  seedTopic(roomId: string, title: string, overrides: Partial<Row> = {}): Row {
    const topic = withDefaults('topics', { room_id: roomId, title, ...overrides })
    this.tables.topics.push(topic)
    return topic
  }

  seedVote(topicId: string, participantId: string, voteValue: string): Row {
    const vote = withDefaults('votes', {
      topic_id: topicId,
      participant_id: participantId,
      vote_value: voteValue,
    })
    this.tables.votes.push(vote)
    return vote
  }
}
