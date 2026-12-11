import { act, render, screen, waitFor, within } from '@testing-library/react'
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
  aPendingParticipant,
  aRejectedParticipant,
  aRevealedTopic,
  aRoom,
  anApprovalRoom,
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
  /** Raw row returned by the display-name lookup (pending / rejected claims). */
  existingClaim?: { id: string; status: string; is_host: boolean } | null
  createdParticipant?: Participant
  joinFails?: boolean
  /** Resolved status of this browser's row when the waiting screen refreshes. */
  refreshedParticipant?: Participant | null
  /** Force the access-setting update to fail so the toggle has to roll back. */
  approvalToggleFails?: boolean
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
    existingClaim: null as { id: string; status: string; is_host: boolean } | null,
    refreshedParticipant: undefined as Participant | null | undefined,
    approvalToggleFails: false,
    ...overrides,
  }

  mocked.rooms.getRoomByInviteCode.mockResolvedValue(
    opts.room ? resolves(opts.room) : resolves(null, { message: 'Room not found' }),
  )
  mocked.rooms.subscribeToRoomEvents.mockReturnValue({ on: jest.fn(), subscribe: jest.fn() } as any)
  mocked.rooms.setRoomRequireApproval.mockResolvedValue(
    opts.approvalToggleFails ? resolves(null, { message: 'update failed' }) : resolves(null),
  )
  mocked.participants.getParticipantsByRoomId.mockResolvedValue(resolves(opts.participants))
  // The waiting screen re-reads its own row: the first read is the restored one,
  // later reads return whatever `refreshedParticipant` says.
  const statusHandler: { current: (() => void) | null } = { current: null }
  let byIdCalls = 0
  mocked.participants.getParticipantById.mockImplementation(async () => {
    byIdCalls += 1
    const usesRefresh =
      opts.refreshedParticipant !== undefined &&
      (opts.restoredParticipant ? byIdCalls > 1 : true)
    const picked = usesRefresh ? opts.refreshedParticipant : opts.restoredParticipant
    return picked ? resolves(picked) : resolves(null, { message: 'not found' })
  })
  mocked.participants.getParticipantByRoomAndName.mockResolvedValue(
    resolves(
      opts.existingClaim ??
        (opts.nameTaken ? { id: 'someone-else', status: 'approved', is_host: false } : null),
    ),
  )
  mocked.participants.countParticipantsByRoomId.mockResolvedValue(
    resolves(opts.participants.filter((p) => p.status === 'approved').map((p) => ({ id: p.id }))),
  )
  mocked.participants.approveParticipant.mockResolvedValue(resolves(null))
  mocked.participants.rejectParticipant.mockResolvedValue(resolves(null))
  mocked.participants.resubmitJoinRequest.mockResolvedValue(resolves(null))
  mocked.participants.removeParticipant.mockResolvedValue(resolves(null))
  mocked.participants.subscribeToParticipantStatus.mockImplementation(((
    _participantId: string,
    onStatusChange: () => void,
  ) => {
    statusHandler.current = onStatusChange
    return { topic: 'participant-status:x' }
  }) as any)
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
  // Pre-reveal reads are flags-only, plus this browser's own row.
  mocked.votes.getVoteFlags.mockResolvedValue(
    resolves((opts.votes ?? []).map((v: any) => ({ participant_id: v.participant_id }))),
  )
  mocked.votes.getOwnVote.mockImplementation(async (_topicId: string, pid: string) =>
    resolves((opts.votes ?? []).find((v: any) => v.participant_id === pid) ?? null),
  )
  mocked.votes.createVote.mockResolvedValue(resolves(null))
  mocked.votes.updateVote.mockResolvedValue(resolves(null))
  mocked.votes.deleteVotesByTopicId.mockResolvedValue(resolves(null))

  localStorage.clear()
  if (opts.savedParticipantId) {
    localStorage.setItem(`participant_${mockInviteCode}`, opts.savedParticipantId)
  }

  return {
    ...opts,
    /** Fire the realtime UPDATE a waiting participant is listening for. */
    emitStatusChange: () => statusHandler.current?.(),
  }
}

const renderRoom = () => render(<RoomPage />)

const joinAs = async (name: string) => {
  const user = userEvent.setup()
  await user.type(screen.getByPlaceholderText('e.g., John Doe'), name)
  await user.click(screen.getByRole('button', { name: /Join as Participant|Request to Join/ }))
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
      status: 'approved',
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

describe('RoomPage — host approval mode', () => {
  it('TC-PLAN190: a gated room sends a request instead of entering the session', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      participants: [aHost()],
      createdParticipant: aPendingParticipant({ id: 'participant-2', display_name: 'Sam' }),
    })

    renderRoom()
    await screen.findByText('Join Planning Poker')
    expect(screen.getByText(/Host approval required:/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Join as Observer/ })).toBeDisabled()

    await joinAs('Sam')

    expect(mocked.participants.createParticipant).toHaveBeenCalledWith({
      room_id: 'room-1',
      display_name: 'Sam',
      is_host: false,
      status: 'pending',
    })
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument()
    expect(localStorage.getItem('participant_ABC123')).toBe('participant-2')
    // The session stays hidden until the Host says yes
    expect(mocked.topics.getTopicsByRoomId).not.toHaveBeenCalled()
    expect(mocked.rooms.subscribeToRoomEvents).not.toHaveBeenCalled()
    expect(screen.queryByText('Cast Your Vote')).not.toBeInTheDocument()
  })

  it('TC-PLAN191: keeps a restored pending row on the waiting screen', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      savedParticipantId: 'participant-2',
      restoredParticipant: aPendingParticipant({ id: 'participant-2', display_name: 'Sam' }),
    })

    renderRoom()

    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument()
    expect(screen.queryByText('Join Planning Poker')).not.toBeInTheDocument()
    expect(mocked.participants.subscribeToParticipantStatus).toHaveBeenCalledWith(
      'participant-2',
      expect.any(Function),
    )
  })

  it('TC-PLAN192: enters the room the moment the row turns approved', async () => {
    const arranged = arrangeRoomPage({
      room: anApprovalRoom(),
      participants: [aHost()],
      createdParticipant: aPendingParticipant({ id: 'participant-2', display_name: 'Sam' }),
      refreshedParticipant: aParticipant({ id: 'participant-2', display_name: 'Sam' }),
    })

    renderRoom()
    await screen.findByText('Join Planning Poker')
    await joinAs('Sam')
    await screen.findByText('Waiting for approval')

    act(() => arranged.emitStatusChange())

    expect(await screen.findByText('Waiting for host to select a topic...')).toBeInTheDocument()
    expect(mocked.participants.unsubscribeFromParticipantStatus).toHaveBeenCalled()
    expect(mocked.topics.getTopicsByRoomId).toHaveBeenCalledWith('room-1')
  })

  it('TC-PLAN193: shows the host the request and approves it', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      savedParticipantId: 'host-1',
      restoredParticipant: aHost(),
      participants: [aHost(), aPendingParticipant()],
    })

    renderRoom()

    expect(await screen.findByText('Join requests (1)')).toBeInTheDocument()
    expect(screen.getByText('Waiting Wendy')).toBeInTheDocument()
    // Waiting rows never enter the roster
    expect(screen.getByText('Participants (1)')).toBeInTheDocument()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Approve' }))

    await waitFor(() =>
      expect(mocked.participants.approveParticipant).toHaveBeenCalledWith('participant-9'),
    )
  })

  it('TC-PLAN194: lets the host reject a request', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      savedParticipantId: 'host-1',
      restoredParticipant: aHost(),
      participants: [aHost(), aPendingParticipant()],
    })

    renderRoom()
    await screen.findByText('Join requests (1)')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Reject' }))

    await waitFor(() =>
      expect(mocked.participants.rejectParticipant).toHaveBeenCalledWith('participant-9'),
    )
    expect(mocked.participants.removeParticipant).not.toHaveBeenCalled()
  })

  it('TC-PLAN195: hides the access panel from an approved member', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      savedParticipantId: 'participant-1',
      restoredParticipant: aParticipant(),
      participants: [aHost(), aParticipant(), aPendingParticipant()],
      topics: [anActiveTopic()],
    })

    renderRoom()

    expect(await screen.findByText('Cast Your Vote')).toBeInTheDocument()
    expect(screen.queryByText('Room Access')).not.toBeInTheDocument()
    expect(screen.getByText('Participants (2)')).toBeInTheDocument()
  })

  it('TC-PLAN196: switches the gate for the room', async () => {
    arrangeRoomPage({
      savedParticipantId: 'host-1',
      restoredParticipant: aHost(),
      participants: [aHost()],
    })

    renderRoom()
    await screen.findByText('Room Access')

    const user = userEvent.setup()
    await user.click(screen.getByRole('checkbox', { name: 'Require host approval to join' }))

    await waitFor(() =>
      expect(mocked.rooms.setRoomRequireApproval).toHaveBeenCalledWith('room-1', true),
    )
    expect(screen.getByText('Join requests (0)')).toBeInTheDocument()
  })

  it('TC-PLAN197: rolls the toggle back when the room row cannot be saved', async () => {
    arrangeRoomPage({
      approvalToggleFails: true,
      savedParticipantId: 'host-1',
      restoredParticipant: aHost(),
      participants: [aHost()],
    })

    renderRoom()
    await screen.findByText('Room Access')

    const user = userEvent.setup()
    await user.click(screen.getByRole('checkbox', { name: 'Require host approval to join' }))

    expect(
      await screen.findByText('Failed to change the access setting. Please try again.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('checkbox', { name: 'Require host approval to join' }),
    ).not.toBeChecked()
  })

  it('TC-PLAN198: a declined request can be sent again', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      savedParticipantId: 'participant-2',
      restoredParticipant: aRejectedParticipant({ id: 'participant-2', display_name: 'Sam' }),
    })

    renderRoom()

    expect(await screen.findByText('Request not approved')).toBeInTheDocument()
    expect(mocked.topics.getTopicsByRoomId).not.toHaveBeenCalled()

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /Request to join again/ }))

    await waitFor(() =>
      expect(mocked.participants.resubmitJoinRequest).toHaveBeenCalledWith('participant-2'),
    )
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument()
  })

  it('TC-PLAN199: cancelling withdraws the request and frees the name', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      savedParticipantId: 'participant-2',
      restoredParticipant: aPendingParticipant({ id: 'participant-2', display_name: 'Sam' }),
    })

    renderRoom()
    await screen.findByText('Waiting for approval')

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Cancel request' }))

    await waitFor(() =>
      expect(mocked.participants.removeParticipant).toHaveBeenCalledWith('participant-2'),
    )
    expect(await screen.findByText('Join Planning Poker')).toBeInTheDocument()
    expect(localStorage.getItem('participant_ABC123')).toBeNull()
  })

  it('TC-PLAN200: re-opens this browser’s own pending row instead of a duplicate', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      participants: [aHost()],
      existingClaim: { id: 'participant-2', status: 'pending', is_host: false },
      refreshedParticipant: aPendingParticipant({ id: 'participant-2', display_name: 'Sam' }),
    })

    renderRoom()
    await screen.findByText('Join Planning Poker')
    await joinAs('Sam')

    expect(mocked.participants.createParticipant).not.toHaveBeenCalled()
    expect(mocked.participants.resubmitJoinRequest).toHaveBeenCalledWith('participant-2')
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument()
  })

  it('TC-PLAN201: the first member still becomes host in a gated room', async () => {
    arrangeRoomPage({
      room: anApprovalRoom(),
      createdParticipant: aHost(),
    })

    renderRoom()
    await screen.findByText('Join Planning Poker')
    await joinAs('Alex')

    expect(mocked.participants.createParticipant).toHaveBeenCalledWith({
      room_id: 'room-1',
      display_name: 'Alex',
      is_host: true,
      status: 'approved',
    })
    expect(await screen.findByText('👑 Host')).toBeInTheDocument()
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
        room_id: 'room-1',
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

  it('TC-PLAN233: no round-value query is issued while the topic stays unrevealed', async () => {
    arrangeHost([anActiveTopic()], [aVote({ id: 'vote-2', participant_id: 'participant-2' })])
    renderRoom()

    await waitFor(() => expect(mocked.votes.getVoteFlags).toHaveBeenCalledWith('topic-1'))
    expect(mocked.votes.getVotesByTopicId).not.toHaveBeenCalled()
  })

  it('TC-PLAN234: the reveal reads the full round before computing the consensus', async () => {
    arrangeHost([anActiveTopic()], [
      aVote({ id: 'vote-1', participant_id: 'participant-1', vote_value: '8' }),
      aVote({ id: 'vote-2', participant_id: 'participant-2', vote_value: '8' }),
    ])
    renderRoom()

    const user = userEvent.setup()
    await user.click(await screen.findByRole('button', { name: /Reveal Votes/ }))

    await waitFor(() =>
      expect(mocked.votes.getVotesByTopicId).toHaveBeenCalledWith('topic-1'),
    )
    expect(mocked.topics.updateTopic).toHaveBeenCalledWith(
      'topic-1',
      expect.objectContaining({ is_revealed: true }),
    )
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
