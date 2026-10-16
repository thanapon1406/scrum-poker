import { supabaseMock } from '@/lib/__mocks__/supabase'
import * as topicsService from '@/services/topics.service'
import { aTopic } from '../../helpers/factories'

jest.mock('@/lib/supabase')

beforeEach(() => {
  supabaseMock.reset()
})

describe('getTopicsByRoomId', () => {
  it('TC-PLAN042: selects all topics for the room, newest first', async () => {
    const topics = [aTopic()]
    supabaseMock.configure({ topics: { data: topics, error: null } })

    const result = await topicsService.getTopicsByRoomId('room-1')

    const builder = supabaseMock.builderFor('topics')
    expect(builder.select).toHaveBeenCalledWith('*')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(builder.order).toHaveBeenCalledWith('created_at', { ascending: false })
    expect(result.data).toEqual(topics)
  })
})

describe('getRevealedTopicsWithVotes', () => {
  it('TC-PLAN043: embeds votes (with participant names) and filters to revealed topics', async () => {
    const topics = [aTopic({ is_revealed: true })]
    supabaseMock.configure({ topics: { data: topics, error: null } })

    const result = await topicsService.getRevealedTopicsWithVotes('room-1')

    const builder = supabaseMock.builderFor('topics')
    const selectArg = builder.select.mock.calls[0][0] as string
    expect(selectArg).toContain('votes')
    expect(selectArg).toContain('participants')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(builder.eq).toHaveBeenCalledWith('is_revealed', true)
    expect(builder.order).toHaveBeenCalledWith('completed_at', { ascending: true })
    expect(result.data).toEqual(topics)
  })
})

describe('createTopic', () => {
  it('TC-PLAN044: inserts the topic payload as given', async () => {
    supabaseMock.configure({ topics: { data: null, error: null } })
    const payload = {
      room_id: 'room-1',
      title: 'User Login',
      description: null,
      is_active: false,
      timer_enabled: true,
      timer_seconds: 60,
    }

    await topicsService.createTopic(payload)

    expect(supabaseMock.builderFor('topics').insert).toHaveBeenCalledWith(payload)
  })

  it('TC-PLAN045: propagates the query error', async () => {
    const queryError = { message: 'insert failed' }
    supabaseMock.configure({ topics: { data: null, error: queryError } })

    const result = await topicsService.createTopic({
      room_id: 'room-1',
      title: 'User Login',
      description: null,
      is_active: false,
      timer_enabled: false,
      timer_seconds: null,
    })

    expect(result.error).toEqual(queryError)
  })
})

describe('updateTopic', () => {
  it('TC-PLAN046: updates the given fields scoped to the topic id', async () => {
    supabaseMock.configure({ topics: { data: null, error: null } })
    const patch = { is_revealed: true, average_score: 5 }

    await topicsService.updateTopic('topic-1', patch)

    const builder = supabaseMock.builderFor('topics')
    expect(builder.update).toHaveBeenCalledWith(patch)
    expect(builder.eq).toHaveBeenCalledWith('id', 'topic-1')
  })
})

describe('deactivateAllTopics', () => {
  it('TC-PLAN047: sets is_active false for every topic in the room', async () => {
    supabaseMock.configure({ topics: { data: null, error: null } })

    await topicsService.deactivateAllTopics('room-1')

    const builder = supabaseMock.builderFor('topics')
    expect(builder.update).toHaveBeenCalledWith({ is_active: false })
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
  })
})

describe('deleteTopic', () => {
  it('TC-PLAN048: deletes the topic by id', async () => {
    supabaseMock.configure({ topics: { data: null, error: null } })

    await topicsService.deleteTopic('topic-1')

    const builder = supabaseMock.builderFor('topics')
    expect(builder.delete).toHaveBeenCalled()
    expect(builder.eq).toHaveBeenCalledWith('id', 'topic-1')
  })
})
