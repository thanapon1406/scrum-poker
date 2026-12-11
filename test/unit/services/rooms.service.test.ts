import { supabaseMock } from '@/lib/__mocks__/supabase'
import * as roomsService from '@/services/rooms.service'
import { aRoom, anApprovalRoom } from '../../helpers/factories'

jest.mock('@/lib/supabase')

beforeEach(() => {
  supabaseMock.reset()
})

describe('createRoom', () => {
  it('TC-PLAN037: inserts a room with the given invite code and returns the created row', async () => {
    const room = aRoom()
    supabaseMock.configure({ rooms: { data: room, error: null } })

    const result = await roomsService.createRoom('ABC123')

    expect(result).toEqual({ data: room, error: null })
    const builder = supabaseMock.builderFor('rooms')
    expect(builder.insert).toHaveBeenCalledWith({ invite_code: 'ABC123', require_approval: false })
    expect(builder.select).toHaveBeenCalled()
    expect(builder.single).toHaveBeenCalled()
  })

  it('TC-PLAN210: stores require_approval when the host opts into approval mode', async () => {
    const room = anApprovalRoom()
    supabaseMock.configure({ rooms: { data: room, error: null } })

    const result = await roomsService.createRoom('ABC123', true)

    expect(supabaseMock.builderFor('rooms').insert).toHaveBeenCalledWith({
      invite_code: 'ABC123',
      require_approval: true,
    })
    expect(result.data).toEqual(room)
  })

  it('TC-PLAN038: propagates the query error', async () => {
    const queryError = { message: 'duplicate key' }
    supabaseMock.configure({ rooms: { data: null, error: queryError } })

    const result = await roomsService.createRoom('ABC123')

    expect(result.data).toBeNull()
    expect(result.error).toEqual(queryError)
  })
})

describe('getRoomByInviteCode', () => {
  it('TC-PLAN039: filters by the upper-cased invite code and expects a single row', async () => {
    const room = aRoom({ invite_code: 'ABC123' })
    supabaseMock.configure({ rooms: { data: room, error: null } })

    const result = await roomsService.getRoomByInviteCode('abc123')

    const builder = supabaseMock.builderFor('rooms')
    expect(builder.select).toHaveBeenCalledWith('*')
    expect(builder.eq).toHaveBeenCalledWith('invite_code', 'ABC123')
    expect(builder.single).toHaveBeenCalled()
    expect(result.data).toEqual(room)
  })
})

describe('setRoomRequireApproval', () => {
  it('TC-PLAN211: turns the join-approval gate on for the room', async () => {
    supabaseMock.configure({ rooms: { data: null, error: null } })

    await roomsService.setRoomRequireApproval('room-1', true)

    const builder = supabaseMock.builderFor('rooms')
    expect(builder.update).toHaveBeenCalledWith({ require_approval: true })
    expect(builder.eq).toHaveBeenCalledWith('id', 'room-1')
  })

  it('TC-PLAN212: reports the query error so the caller can roll the toggle back', async () => {
    supabaseMock.configure({ rooms: { data: null, error: { message: 'rls denied' } } })

    const result = await roomsService.setRoomRequireApproval('room-1', false)

    expect(result.error).toEqual({ message: 'rls denied' })
  })
})

describe('subscribeToRoomEvents', () => {
  it('TC-PLAN040: registers participant, topic and vote listeners on a room channel', () => {
    const onParticipantChange = jest.fn()
    const onTopicChange = jest.fn()
    const onVoteChange = jest.fn()

    const channel = roomsService.subscribeToRoomEvents(
      'room-1',
      onParticipantChange,
      onTopicChange,
      onVoteChange,
    )

    expect(supabaseMock.channel).toHaveBeenCalledWith('room:room-1')
    const channelMock = supabaseMock.channel.mock.results[0].value

    expect(channelMock.on).toHaveBeenCalledTimes(3)
    expect(channelMock.on).toHaveBeenNthCalledWith(
      1,
      'postgres_changes',
      expect.objectContaining({
        event: '*',
        schema: 'public',
        table: 'participants',
        filter: 'room_id=eq.room-1',
      }),
      onParticipantChange,
    )
    expect(channelMock.on).toHaveBeenNthCalledWith(
      2,
      'postgres_changes',
      expect.objectContaining({
        event: '*',
        schema: 'public',
        table: 'topics',
        filter: 'room_id=eq.room-1',
      }),
      onTopicChange,
    )
    expect(channelMock.on).toHaveBeenNthCalledWith(
      3,
      'postgres_changes',
      expect.objectContaining({
        event: '*',
        schema: 'public',
        table: 'votes',
        filter: 'room_id=eq.room-1',
      }),
      onVoteChange,
    )
    expect(channelMock.subscribe).toHaveBeenCalled()
    expect(channel).toBe(channelMock)
  })
})

describe('unsubscribeFromRoomEvents', () => {
  it('TC-PLAN041: removes the given channel', () => {
    const channel = { topic: 'room:room-1' }

    roomsService.unsubscribeFromRoomEvents(channel)

    expect(supabaseMock.supabase.removeChannel).toHaveBeenCalledWith(channel)
  })
})
