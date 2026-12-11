import { supabaseMock } from '@/lib/__mocks__/supabase'
import * as votesService from '@/services/votes.service'
import { aVote, aVoteWithParticipant } from '../../helpers/factories'

jest.mock('@/lib/supabase')

beforeEach(() => {
  supabaseMock.reset()
})

describe('getVotesByTopicId', () => {
  it('TC-PLAN049: selects votes with the embedded participant', async () => {
    const votes = [aVoteWithParticipant()]
    supabaseMock.configure({ votes: { data: votes, error: null } })

    const result = await votesService.getVotesByTopicId('topic-1')

    const builder = supabaseMock.builderFor('votes')
    const selectArg = builder.select.mock.calls[0][0] as string
    expect(selectArg).toContain('participant:participants')
    expect(builder.eq).toHaveBeenCalledWith('topic_id', 'topic-1')
    expect(result.data).toEqual(votes)
  })
})

describe('createVote', () => {
  it('TC-PLAN050: inserts the vote payload', async () => {
    supabaseMock.configure({ votes: { data: null, error: null } })
    const payload = { topic_id: 'topic-1', participant_id: 'participant-1', vote_value: '5' }

    await votesService.createVote(payload)

    expect(supabaseMock.builderFor('votes').insert).toHaveBeenCalledWith(payload)
  })
})

describe('updateVote', () => {
  it('TC-PLAN051: updates only the vote value, scoped to the vote id', async () => {
    supabaseMock.configure({ votes: { data: null, error: null } })

    await votesService.updateVote('vote-1', '8')

    const builder = supabaseMock.builderFor('votes')
    expect(builder.update).toHaveBeenCalledWith({ vote_value: '8' })
    expect(builder.eq).toHaveBeenCalledWith('id', 'vote-1')
  })
})

describe('deleteVotesByTopicId', () => {
  it('TC-PLAN052: deletes all votes for the topic', async () => {
    supabaseMock.configure({ votes: { data: null, error: null } })

    await votesService.deleteVotesByTopicId('topic-1')

    const builder = supabaseMock.builderFor('votes')
    expect(builder.delete).toHaveBeenCalled()
    expect(builder.eq).toHaveBeenCalledWith('topic_id', 'topic-1')
  })
})

describe('getVoteFlags', () => {
  it('TC-PLAN230: selects only participant_id, so a score cannot appear in the response body', async () => {
    supabaseMock.configure({ votes: { data: [{ participant_id: 'participant-1' }], error: null } })

    await votesService.getVoteFlags('topic-1')

    const builder = supabaseMock.builderFor('votes')
    expect(builder.select).toHaveBeenCalledWith('participant_id')
    expect(builder.eq).toHaveBeenCalledWith('topic_id', 'topic-1')
  })
})

describe('getOwnVote', () => {
  it('TC-PLAN231: reads the caller row only and requests id and value', async () => {
    supabaseMock.configure({ votes: { data: aVote(), error: null } })

    await votesService.getOwnVote('topic-1', 'participant-1')

    const builder = supabaseMock.builderFor('votes')
    expect(builder.select).toHaveBeenCalledWith('id, vote_value')
    expect(builder.eq).toHaveBeenCalledWith('topic_id', 'topic-1')
    expect(builder.eq).toHaveBeenCalledWith('participant_id', 'participant-1')
    expect(builder.maybeSingle).toHaveBeenCalled()
  })
})

describe('createVote room scope', () => {
  it('TC-PLAN232: persists room_id so realtime frames can be filtered per room', async () => {
    supabaseMock.configure({ votes: { data: null, error: null } })
    const payload = {
      topic_id: 'topic-1',
      participant_id: 'participant-1',
      vote_value: '5',
      room_id: 'room-1',
    }

    await votesService.createVote(payload)

    expect(supabaseMock.builderFor('votes').insert).toHaveBeenCalledWith(payload)
  })
})
