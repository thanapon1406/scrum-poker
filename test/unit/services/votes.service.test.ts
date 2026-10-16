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
