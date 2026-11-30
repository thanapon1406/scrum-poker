import { Database } from './database.types'

// Table types
export type Room = Database['public']['Tables']['rooms']['Row']
export type Participant = Database['public']['Tables']['participants']['Row']
export type Topic = Database['public']['Tables']['topics']['Row']
export type Vote = Database['public']['Tables']['votes']['Row']

// Insert types
export type InsertRoom = Database['public']['Tables']['rooms']['Insert']
export type InsertParticipant = Database['public']['Tables']['participants']['Insert']
export type InsertTopic = Database['public']['Tables']['topics']['Insert']
export type InsertVote = Database['public']['Tables']['votes']['Insert']

// Update types
export type UpdateRoom = Database['public']['Tables']['rooms']['Update']
export type UpdateParticipant = Database['public']['Tables']['participants']['Update']
export type UpdateTopic = Database['public']['Tables']['topics']['Update']
export type UpdateVote = Database['public']['Tables']['votes']['Update']

// Join lifecycle used by the Host-Approval mode (migration 006).
// 'pending'  -> join request submitted, waiting for the Host, no room data shown
// 'approved' -> full member, can see the room and vote
// 'rejected' -> the Host declined the request; the row is kept so the name stays
//               reserved and the person can request to join again
export type ParticipantStatus = Participant['status']

export const PARTICIPANT_STATUSES: readonly ParticipantStatus[] = [
  'pending',
  'approved',
  'rejected',
] as const

/**
 * True when the participant may see the room (topics, roster, votes).
 * Rows written before migration 006 have no status and count as approved.
 */
export const canEnterRoom = (participant?: Pick<Participant, 'status'> | null) =>
  (participant?.status ?? 'approved') === 'approved'

// Vote card values - Story Points with Estimate Time
export const VOTE_VALUES = [
  '0',      // 0 hours
  '1/2',    // 0.5 hours
  '1',      // 1 hour
  '2',      // 2 hours
  '3.5',    // 3.5 hours
  '5',      // 5 hours
  '7',      // 7 hours
  '10.5',   // 10.5 hours
  '14',     // 14 hours (2 days)
  '17.5',   // 17.5 hours
  '21',     // 21 hours (3 days)
  '40',     // 40 hours (1 week)
  '?',      // Unknown
  '☕',     // Break
] as const

export type VoteValue = (typeof VOTE_VALUES)[number]

// Helper type for votes with participant info
export type VoteWithParticipant = Vote & {
  participant: Participant
}

// Helper type for topics with votes
export type TopicWithVotes = Topic & {
  votes: VoteWithParticipant[]
}

// Realtime event types
export type RealtimeEvent =
  | 'participant_joined'
  | 'participant_left'
  | 'vote_submitted'
  | 'votes_revealed'
  | 'votes_reset'
  | 'topic_changed'
  | 'topic_created'

export interface RealtimePayload {
  event: RealtimeEvent
  timestamp: string
  data?: any
}

// Presence state for online participants
export interface PresenceState {
  participant_id: string
  display_name: string
  is_host: boolean
  online_at: string
}
