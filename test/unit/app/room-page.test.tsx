import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import RoomPage from '@/app/room/[inviteCode]/page'
import * as participantsService from '@/services/participants.service'
import * as roomsService from '@/services/rooms.service'
import * as topicsService from '@/services/topics.service'
import * as votesService from '@/services/votes.service'
import type { Participant, Topic, Vote } from '@/types'
import {
  aHost,
  aParticipant,
  aRevealedTopic,
  aRoom,
  aTopic,
  aVote,
  anActiveTopic,
} from '../../helpers/factories'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn(), prefetch: jest.fn() }),
  useParams: () => ({ inviteCode: mockInviteCode }),
}))

const mockPush = jest.fn()
const mockInviteCode = 'ABC123'

jest.mock('@/services/rooms.service')
jest.mock('@/services/participants.service')
jest.mock('@/services/topics.service')
jest.mock('@/services/votes.service')

const mocked = {
  rooms: jest.mocked(roomsService),
  participants: jest.mocked(participantsService),
  topics: jest.mocked(topicsService),
  votes: jest.mocked(votesService),
}

const resolves = (data: any, error: any = null) => ({ data, error }) as any

interface RoomOverrides {
  room?: any
  roomError?: any
  savedParticipantId?: string | null
  restoredParticipant?: Participant | null
  participants?: Participant[]
  topics?: Topic[]
  votes?: Vote[]
  nameTaken?: boolean
  createdParticipant?: Participant
  joinFails?: boolean
}

/**
 * Wires every mocked service with sensible defaults for the room page.
 * Call before renderRoom(); overrides only spell out what the test cares about.
 */
function arrangeRoomPage(overrides: RoomOverrides = {}) {
  const opts = {
    room: aRoom(),
    savedParticipantId: null as string | null,
    restoredParticipant: null as Participant | null,
    participants: [] as Participant[],
    topics: [] as Topic[],
    votes: [] as Vote[],
    createdParticipant: aParticipant(),
    ...overrides,
  }

  mocked.rooms.getRoomByInviteCode.mockResolvedValue(
    opts.room ? resolves(opts.room) : resolves(null, { message: 'Room not found' }),
  )
  mocked.rooms.subscribeToRoomEvents.mockReturnValue({ on: jest.fn(), subscribe: jest.fn() } as any)
  mocked.participants.getParticipantsByRoomId.mockResolvedValue(resolves(opts.participants))
  mocked.participants.getParticipantById.mockResolvedValue(
    opts.restoredParticipant
      ? resolves(opts.restoredParticipant)
      : resolves(null, { message: 'not found' }),
  )
  mocked.participants.getParticipantByRoomAndName.mockResolvedValue(
    opts.nameTaken ? resolves({ id: 'someone-else' }) : resolves(null),
  )
  mocked.participants.countParticipantsByRoomId.mockResolvedValue(
    resolves(opts.participants.map((p) => ({ id: p.id }))),
  )
  mocked.participants.createParticipant.mockResolvedValue(
    opts.joinFails
      ? resolves(null, { message: 'insert failed' })
      : resolves(opts.createdParticipant),
  )
  mocked.topics.getTopicsByRoomId.mockResolvedValue(resolves(opts.topics))
  mocked.topics.getRevealedTopicsWithVotes.mockResolvedValue(resolves([]))
  mocked.topics.updateTopic.mockResolvedValue(resolves(null))
  mocked.topics.deactivateAllTopics.mockResolvedValue(resolves(null))
  mocked.votes.getVotesByTopicId.mockResolvedValue(resolves(opts.votes))
  mocked.votes.createVote.mockResolvedValue(resolves(null))
  mocked.votes.updateVote.mockResolvedValue(resolves(null))
  mocked.votes.deleteVotesByTopicId.mockResolvedValue(resolves(null))

  localStorage.clear()
  if (opts.savedParticipantId) {
    localStorage.setItem(`participant_${mockInviteCode}`, opts.savedParticipantId)
  }

  return opts
}

const renderRoom = () => render(<RoomPage />)

const joinAs = async (name: string) => {
  const user = userEvent.setup()
  await user.type(screen.getByPlaceholderText('e.g., John Doe'), name)
  await user.click(screen.getByRole('button', { name: /Join as Participant/ }))
}

beforeEach(() => {
  mockPush.mockClear()
})

describe('RoomPage — loading and errors', () => {
  it('TC-PLAN139: shows a loading spinner while fetching the room', () => {
    arrangeRoomPage()
    mocked.rooms.getRoomByInviteCode.mockReturnValue(new Promise(() => {}) as any)

    renderRoom()

    expect(screen.getByText('Loading room...')).toBeInTheDocument()
  })

  it('TC-PLAN140: shows the not-found state for an unknown room and navigates home', async () => {
    arrangeRoomPage({ room: null })

    renderRoom()

    expect(await screen.findByText('Room Not Found')).toBeInTheDocument()
    expect(screen.getByText('Room not found')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Go Home' }))
    expect(mockPush).toHaveBeenCalledWith('/')
  })
})

describe('RoomPage — joining', () => {
  it('TC-PLAN141: asks for a display name and disables joining without one', async () => {
    arrangeRoomPage()

    renderRoom()

    expect(await screen.findByText('Join Planning Poker')).toBeInTheDocument()
    expect(screen.getByText('Be the first to join!')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Join as Participant/ })).toBeDisabled()
  })

  it('TC-PLAN142: makes the first participant the host', async () => {
    arrangeRoomPage({ createdParticipant: aHost() })

    renderRoom()
    await screen.findByText('Join Planning Poker')
    await joinAs('Alex')

    expect(mocked.participants.createParticipant).toHaveBeenCalledWith({
      room_id: 'room-1',
      display_name: 'Alex',
      is_host: true,
    })
    expect(localStorage.getItem('participant_ABC123')).toBe('host-1')

    // Host lands in the room with an empty topic list, host controls and the deck placeholder
    expect(await screen.findByText('👑 Host')).toBeInTheDocument()
    expect(screen.getByText('Create a topic to start estimating')).toBeInTheDocument()
    expect(screen.getByText('Select or create a topic to start voting')).toBeInTheDocument()
  })

  it('TC-PLAN143: does not make late joiners the host', async () => {
    arrangeRoomPage({
      participants: [aHost()],
      createdParticipant: aParticipant({ id: 'participant-2', display_name: 'Sam' }),
    })

    renderRoom()
    await screen.findByText('Join Planning Poker')
    expect(screen.getByText('1 person already in room')).toBeInTheDocument()
    await joinAs('Sam')

    expect(await screen.findByText('Waiting for host to select a topic...')).toBeInTheDocument()
    expect(mocked.participants.createParticipant).toHaveBeenCalledWith(
      expect.objectContaining({ display_name: 'Sam', is_host: false }),
    )
  })

  it('TC-PLAN144: rejects a display name that is already taken', async () => {
    arrangeRoomPage({ nameTaken: true })

    renderRoom()
    await screen.findByText('Join Planning Poker')
    await joinAs('Alex')

    expect(
      await screen.findByText('This name is already taken. Please choose another.'),
    ).toBeInTheDocument()
    expect(mocked.participants.createParticipant).not.toHaveBeenCalled()
  })

  it('TC-PLAN145: shows an error when joining fails', async () => {
    arrangeRoomPage({ joinFails: true })

    renderRoom()
    await screen.findByText('Join Planning Poker')
    await joinAs('Alex')

    expect(
      await screen.findByText('Failed to join room. Please try again.'),
    ).toBeInTheDocument()
  })

  it('TC-PLAN146: joins as an observer without touching the database and without voting rights', async () => {
    arrangeRoomPage({ participants: [aHost()], topics: [anActiveTopic()] })

    renderRoom()
    await screen.findByText('Join Planning Poker')

    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText('e.g., John Doe'), 'Watcher')
    await user.click(screen.getByRole('button', { name: /Join as Observer/ }))

    expect(await screen.findByText('You can watch the voting but cannot participate')).toBeInTheDocument()
    expect(screen.getByText('Waiting for Votes (Observer Mode)')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '5 5h' })).not.toBeInTheDocument()
    expect(mocked.participants.createParticipant).not.toHaveBeenCalled()
    expect(localStorage.getItem('participant_ABC123')).toBeNull()
  })

  it('TC-PLAN147: restores a returning participant from localStorage', async () => {
    arrangeRoomPage({ savedParticipantId: 'host-1', restoredParticipant: aHost() })

    renderRoom()

    expect(await screen.findByText('👑 Host')).toBeInTheDocument()
    expect(mocked.participants.getParticipantById).toHaveBeenCalledWith('host-1')
    expect(screen.queryByText('Join Planning Poker')).not.toBeInTheDocument()
  })

  it('TC-PLAN148: clears stale localStorage and falls back to the join screen', async () => {
    arrangeRoomPage({ savedParticipantId: 'ghost-id', restoredParticipant: null })

    renderRoom()

    expect(await screen.findByText('Join Planning Poker')).toBeInTheDocument()
    await waitFor(() => {
      expect(localStorage.getItem('participant_ABC123')).toBeNull()
    })
  })
})

describe('RoomPage — voting', () => {
  const arrangeVoter = (votes: Vote[] = []) =>
    arrangeRoomPage({
      savedParticipantId: 'participant-1',
      restoredParticipant: aParticipant(),
      participants: [aHost()],
      topics: [anActiveTopic()],
      votes,
    })

  it('TC-PLAN149: inserts a new vote when the participant has not voted yet', async () => {
    arrangeVoter()
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: '5 5h' }))

    await waitFor(() => {
      expect(mocked.votes.createVote).toHaveBeenCalledWith({
        topic_id: 'topic-1',
        participant_id: 'participant-1',
        vote_value: '5',
      })
    })
    expect(mocked.votes.updateVote).not.toHaveBeenCalled()
  })

  it('TC-PLAN150: updates the existing vote instead of inserting a second one', async () => {
    arrangeVoter([aVote({ id: 'vote-1', participant_id: 'participant-1', vote_value: '3' })])
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: '7 7h' }))

    await waitFor(() => {
      expect(mocked.votes.updateVote).toHaveBeenCalledWith('vote-1', '7')
    })
    expect(mocked.votes.createVote).not.toHaveBeenCalled()
  })
})

describe('RoomPage — host actions', () => {
  const arrangeHost = (topics: Topic[], votes: Vote[] = []) =>
    arrangeRoomPage({
      savedParticipantId: 'host-1',
      restoredParticipant: aHost(),
      participants: [aHost()],
      topics,
      votes,
    })

  it('TC-PLAN151: reveals votes with the calculated average and duration', async () => {
    arrangeHost(
      [anActiveTopic()],
      [
        aVote({ id: 'vote-1', participant_id: 'participant-1', vote_value: '5' }),
        aVote({ id: 'vote-2', participant_id: 'participant-2', vote_value: '5' }),
      ],
    )
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /Reveal Votes/ }))

    await waitFor(() => {
      expect(mocked.topics.updateTopic).toHaveBeenCalledWith(
        'topic-1',
        expect.objectContaining({
          is_revealed: true,
          average_score: 5,
          completed_at: expect.any(String),
          discussion_duration_seconds: expect.any(Number),
        }),
      )
    })
  })

  it('TC-PLAN152: resets votes and clears the reveal state', async () => {
    arrangeHost([anActiveTopic()], [aVote()])
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /Reset Votes/ }))

    await waitFor(() => {
      expect(mocked.votes.deleteVotesByTopicId).toHaveBeenCalledWith('topic-1')
    })
    expect(mocked.topics.updateTopic).toHaveBeenCalledWith(
      'topic-1',
      expect.objectContaining({
        is_revealed: false,
        average_score: null,
        completed_at: null,
        is_overtime: false,
      }),
    )
  })

  it('TC-PLAN153: deactivates all topics and activates the selected one', async () => {
    arrangeHost([anActiveTopic(), aTopic({ id: 'topic-2', title: 'Payments' })])
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByText('Payments'))

    await waitFor(() => {
      expect(mocked.topics.deactivateAllTopics).toHaveBeenCalledWith('room-1')
    })
    // previous topic gets its timer state reset, the new one is activated fresh
    expect(mocked.topics.updateTopic).toHaveBeenNthCalledWith(
      1,
      'topic-1',
      expect.objectContaining({ discussion_started_at: null, is_overtime: false }),
    )
    expect(mocked.topics.updateTopic).toHaveBeenNthCalledWith(
      2,
      'topic-2',
      expect.objectContaining({
        is_active: true,
        is_revealed: false,
        discussion_started_at: expect.any(String),
      }),
    )
  })

  it('TC-PLAN154: does not reset a revealed previous topic when switching', async () => {
    arrangeHost([aRevealedTopic({ is_active: true }), aTopic({ id: 'topic-2', title: 'Payments' })])
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByText('Payments'))

    await waitFor(() => {
      expect(mocked.topics.updateTopic).toHaveBeenCalledWith(
        'topic-2',
        expect.objectContaining({ is_active: true }),
      )
    })
    expect(mocked.topics.updateTopic).toHaveBeenCalledTimes(1)
  })

  it('TC-PLAN155: flags overtime exactly once when the timer expires', async () => {
    arrangeHost([
      anActiveTopic({
        timer_enabled: true,
        timer_seconds: 60,
        discussion_started_at: new Date(Date.now() - 120_000).toISOString(),
      }),
    ])
    renderRoom()

    expect(await screen.findByText(/Overtime: 0m 00s/)).toBeInTheDocument()
    await waitFor(() => {
      expect(mocked.topics.updateTopic).toHaveBeenCalledWith('topic-1', { is_overtime: true })
    })
  })

  it('TC-PLAN156: shows a countdown badge for a running timed topic', async () => {
    arrangeHost([
      anActiveTopic({
        timer_enabled: true,
        timer_seconds: 60,
        discussion_started_at: new Date(Date.now() - 10_000).toISOString(),
      }),
    ])
    renderRoom()

    expect(await screen.findByText(/Countdown: 0m (49|50)s/)).toBeInTheDocument()
    expect(mocked.topics.updateTopic).not.toHaveBeenCalled()
  })

  it('TC-PLAN157: offers the session summary once a topic has been revealed', async () => {
    arrangeHost([aRevealedTopic()])
    mocked.topics.getRevealedTopicsWithVotes.mockResolvedValue(
      resolves([
        {
          ...aRevealedTopic(),
          votes: [{ vote_value: '5', participant: { display_name: 'Alex' } }],
        },
      ]),
    )
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /View Session Summary/ }))

    const modal = await screen.findByText('📊 Session Summary')
    expect(modal).toBeInTheDocument()
    expect(mocked.topics.getRevealedTopicsWithVotes).toHaveBeenCalledWith('room-1')
    expect(within(screen.getByText('📊 Session Summary').closest('.fixed') as HTMLElement).getByText('Alex')).toBeInTheDocument()
  })
})

describe('RoomPage — leaving', () => {
  it('TC-PLAN158: navigates back home from the header', async () => {
    arrangeRoomPage({ savedParticipantId: 'host-1', restoredParticipant: aHost() })
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: 'Leave' }))

    expect(mockPush).toHaveBeenCalledWith('/')
  })
})
