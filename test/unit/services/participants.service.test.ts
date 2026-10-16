import { supabaseMock } from '@/lib/__mocks__/supabase'
import * as participantsService from '@/services/participants.service'
import { aParticipant } from '../../helpers/factories'

jest.mock('@/lib/supabase')

beforeEach(() => {
  supabaseMock.reset()
})

describe('getParticipantsByRoomId', () => {
  it('TC-PLAN053: selects all participants for the room, in join order', async () => {
    const participants = [aParticipant()]
    supabaseMock.configure({ participants: { data: participants, error: null } })

    const result = await participantsService.getParticipantsByRoomId('room-1')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.select).toHaveBeenCalledWith('*')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(builder.order).toHaveBeenCalledWith('joined_at', { ascending: true })
    expect(result.data).toEqual(participants)
  })
})

describe('getParticipantById', () => {
  it('TC-PLAN054: fetches a single participant by id', async () => {
    const participant = aParticipant()
    supabaseMock.configure({ participants: { data: participant, error: null } })

    const result = await participantsService.getParticipantById('participant-1')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.eq).toHaveBeenCalledWith('id', 'participant-1')
    expect(builder.single).toHaveBeenCalled()
    expect(result.data).toEqual(participant)
  })
})

describe('getParticipantByRoomAndName', () => {
  it('TC-PLAN055: looks up the id by room and display name, allowing no match', async () => {
    supabaseMock.configure({ participants: { data: { id: 'participant-1' }, error: null } })

    const result = await participantsService.getParticipantByRoomAndName('room-1', 'Alex')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.select).toHaveBeenCalledWith('id')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(builder.eq).toHaveBeenCalledWith('display_name', 'Alex')
    expect(builder.maybeSingle).toHaveBeenCalled()
    expect(result.data).toEqual({ id: 'participant-1' })
  })
})

describe('countParticipantsByRoomId', () => {
  it('TC-PLAN056: selects ids for the room so the caller can count them', async () => {
    const rows = [{ id: 'participant-1' }, { id: 'participant-2' }]
    supabaseMock.configure({ participants: { data: rows, error: null } })

    const result = await participantsService.countParticipantsByRoomId('room-1')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.select).toHaveBeenCalledWith('id')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(result.data).toEqual(rows)
  })
})

describe('createParticipant', () => {
  it('TC-PLAN057: inserts the participant and returns the created row', async () => {
    const participant = aParticipant()
    supabaseMock.configure({ participants: { data: participant, error: null } })
    const payload = { room_id: 'room-1', display_name: 'Alex', is_host: true }

    const result = await participantsService.createParticipant(payload)

    const builder = supabaseMock.builderFor('participants')
    expect(builder.insert).toHaveBeenCalledWith(payload)
    expect(builder.select).toHaveBeenCalled()
    expect(builder.single).toHaveBeenCalled()
    expect(result.data).toEqual(participant)
  })
})

describe('updateParticipantName', () => {
  it('TC-PLAN058: updates the display name, scoped to the participant id', async () => {
    supabaseMock.configure({ participants: { data: null, error: null } })

    await participantsService.updateParticipantName('participant-1', 'Alexandra')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.update).toHaveBeenCalledWith({ display_name: 'Alexandra' })
    expect(builder.eq).toHaveBeenCalledWith('id', 'participant-1')
  })
})
