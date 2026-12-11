import type { Participant, Room, Topic, Vote, VoteWithParticipant } from '@/types'

const ISO = '2024-01-15T10:00:00.000Z'

/**
 * Domain object factories. The `a*` naming keeps them short and collision-free
 * with service functions of the same name (e.g. `createRoom` in rooms.service).
 * Every factory accepts a partial override so tests only spell out what matters.
 */

export const aRoom = (overrides: Partial<Room> = {}): Room => ({
  id: 'room-1',
  invite_code: 'ABC123',
  created_at: ISO,
  updated_at: ISO,
  is_active: true,
  require_approval: false,
  ...overrides,
})

export const anApprovalRoom = (overrides: Partial<Room> = {}): Room =>
  aRoom({ require_approval: true, ...overrides })

export const aParticipant = (overrides: Partial<Participant> = {}): Participant => ({
  id: 'participant-1',
  room_id: 'room-1',
  display_name: 'Alex',
  is_host: false,
  joined_at: ISO,
  last_seen_at: ISO,
  status: 'approved',
  ...overrides,
})

export const aPendingParticipant = (overrides: Partial<Participant> = {}): Participant =>
  aParticipant({ id: 'participant-9', display_name: 'Waiting Wendy', status: 'pending', ...overrides })

export const aRejectedParticipant = (overrides: Partial<Participant> = {}): Participant =>
  aParticipant({ id: 'participant-8', display_name: 'Ralph', status: 'rejected', ...overrides })

export const aHost = (overrides: Partial<Participant> = {}): Participant =>
  aParticipant({ id: 'host-1', display_name: 'Host', is_host: true, ...overrides })

export const aTopic = (overrides: Partial<Topic> = {}): Topic => ({
  id: 'topic-1',
  room_id: 'room-1',
  title: 'User Login',
  description: null,
  is_active: false,
  is_revealed: false,
  average_score: null,
  created_at: ISO,
  timer_enabled: false,
  timer_seconds: null,
  discussion_started_at: null,
  completed_at: null,
  discussion_duration_seconds: null,
  is_overtime: false,
  ...overrides,
})

export const anActiveTopic = (overrides: Partial<Topic> = {}): Topic =>
  aTopic({ is_active: true, ...overrides })

export const aRevealedTopic = (overrides: Partial<Topic> = {}): Topic =>
  aTopic({ is_revealed: true, ...overrides })

export const aVote = (overrides: Partial<Vote> = {}): Vote => ({
  id: 'vote-1',
  topic_id: 'topic-1',
  participant_id: 'participant-1',
  room_id: 'room-1',
  vote_value: '5',
  created_at: ISO,
  updated_at: ISO,
  ...overrides,
})

export const aVoteWithParticipant = (
  overrides: Partial<VoteWithParticipant> & { participant?: Participant } = {},
): VoteWithParticipant => {
  const { participant, ...voteOverrides } = overrides
  return { ...aVote(voteOverrides), participant: participant ?? aParticipant() }
}
