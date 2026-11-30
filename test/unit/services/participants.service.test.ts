import { supabaseMock } from '@/lib/__mocks__/supabase'
import * as participantsService from '@/services/participants.service'
import { aParticipant, aPendingParticipant } from '../../helpers/factories'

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

describe('getParticipantsByStatus', () => {
  it('TC-PLAN053b: filters a single status slice of the room, in join order', async () => {
    const pending = [aPendingParticipant()]
    supabaseMock.configure({ participants: { data: pending, error: null } })

    const result = await participantsService.getParticipantsByStatus('room-1', 'pending')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.select).toHaveBeenCalledWith('*')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(builder.eq).toHaveBeenCalledWith('status', 'pending')
    expect(builder.order).toHaveBeenCalledWith('joined_at', { ascending: true })
    expect(result.data).toEqual(pending)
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
  it('TC-PLAN055: looks up id/status by room and display name, allowing no match', async () => {
    const claim = { id: 'participant-1', status: 'approved', is_host: false }
    supabaseMock.configure({ participants: { data: claim, error: null } })

    const result = await participantsService.getParticipantByRoomAndName('room-1', 'Alex')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.select).toHaveBeenCalledWith('id, status, is_host')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(builder.eq).toHaveBeenCalledWith('display_name', 'Alex')
    expect(builder.maybeSingle).toHaveBeenCalled()
    expect(result.data).toEqual(claim)
  })
})

describe('countParticipantsByRoomId', () => {
  it('TC-PLAN056: counts only approved members so a waiting row cannot claim the host role', async () => {
    const rows = [{ id: 'participant-1' }, { id: 'participant-2' }]
    supabaseMock.configure({ participants: { data: rows, error: null } })

    const result = await participantsService.countParticipantsByRoomId('room-1')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.select).toHaveBeenCalledWith('id')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(builder.eq).toHaveBeenCalledWith('status', 'approved')
    expect(result.data).toEqual(rows)
  })
})

describe('createParticipant', () => {
  it('TC-PLAN057: defaults a new row to approved and returns the created row', async () => {
    const participant = aParticipant()
    supabaseMock.configure({ participants: { data: participant, error: null } })
    const payload = { room_id: 'room-1', display_name: 'Alex', is_host: true }

    const result = await participantsService.createParticipant(payload)

    const builder = supabaseMock.builderFor('participants')
    expect(builder.insert).toHaveBeenCalledWith({ ...payload, status: 'approved' })
    expect(builder.select).toHaveBeenCalled()
    expect(builder.single).toHaveBeenCalled()
    expect(result.data).toEqual(participant)
  })

  it('TC-PLAN057b: keeps an explicit pending status for a gated room', async () => {
    supabaseMock.configure({ participants: { data: aPendingParticipant(), error: null } })
    const payload = {
      room_id: 'room-1',
      display_name: 'Waiting Wendy',
      is_host: false,
      status: 'pending' as const,
    }

    await participantsService.createParticipant(payload)

    expect(supabaseMock.builderFor('participants').insert).toHaveBeenCalledWith(payload)
  })
})

describe('approveParticipant', () => {
  it('TC-PLAN057c: sets the status to approved, scoped to the participant id', async () => {
    supabaseMock.configure({ participants: { data: null, error: null } })

    await participantsService.approveParticipant('participant-9')

    const builder = supabaseMock.builderFor('participants')
    const update = builder.update.mock.calls[0][0]
    expect(update.status).toBe('approved')
    expect(builder.eq).toHaveBeenCalledWith('id', 'participant-9')
  })
})

describe('rejectParticipant', () => {
  it('TC-PLAN057d: keeps the row and marks it rejected instead of deleting it', async () => {
    supabaseMock.configure({ participants: { data: null, error: null } })

    await participantsService.rejectParticipant('participant-9')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.update).toHaveBeenCalledWith({ status: 'rejected' })
    expect(builder.delete).not.toHaveBeenCalled()
    expect(builder.eq).toHaveBeenCalledWith('id', 'participant-9')
  })
})

describe('resubmitJoinRequest', () => {
  it('TC-PLAN057e: moves a declined request back to pending with a fresh joined_at', async () => {
    supabaseMock.configure({ participants: { data: null, error: null } })

    await participantsService.resubmitJoinRequest('participant-9')

    const builder = supabaseMock.builderFor('participants')
    const update = builder.update.mock.calls[0][0]
    expect(update.status).toBe('pending')
    expect(new Date(update.joined_at).getTime()).toBeLessThanOrEqual(Date.now() + 1000)
    expect(builder.eq).toHaveBeenCalledWith('id', 'participant-9')
  })
})

describe('removeParticipant', () => {
  it('TC-PLAN057f: deletes the row so the display name is free again', async () => {
    supabaseMock.configure({ participants: { data: null, error: null } })

    await participantsService.removeParticipant('participant-9')

    const builder = supabaseMock.builderFor('participants')
    expect(builder.delete).toHaveBeenCalled()
    expect(builder.eq).toHaveBeenCalledWith('id', 'participant-9')
  })
})

describe('subscribeToParticipantStatus', () => {
  it('TC-PLAN057g: watches only this participant row for updates', () => {
    const onStatusChange = jest.fn()

    const channel = participantsService.subscribeToParticipantStatus('participant-9', onStatusChange)

    expect(supabaseMock.channel).toHaveBeenCalledWith('participant-status:participant-9')
    const channelMock = supabaseMock.channel.mock.results[0].value
    expect(channelMock.on).toHaveBeenCalledWith(
      'postgres_changes',
      expect.objectContaining({
        event: 'UPDATE',
        schema: 'public',
        table: 'participants',
        filter: 'id=eq.participant-9',
      }),
      onStatusChange,
    )
    expect(channelMock.subscribe).toHaveBeenCalled()
    expect(channel).toBe(channelMock)
  })
})

describe('unsubscribeFromParticipantStatus', () => {
  it('TC-PLAN057h: removes the given channel', () => {
    const channel = { topic: 'participant-status:participant-9' }

    participantsService.unsubscribeFromParticipantStatus(channel)

    expect(supabaseMock.supabase.removeChannel).toHaveBeenCalledWith(channel)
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
