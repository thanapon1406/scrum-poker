import { supabase } from '@/lib/supabase'
import type { ParticipantStatus } from '@/types'

export const getParticipantsByRoomId = async (roomId: string) => {
  return supabase
    .from('participants')
    .select('*')
    .eq('room_id', roomId)
    .order('joined_at', { ascending: true })
}

/**
 * One status slice of a room. The Host renders the join-request list from
 * `getParticipantsByStatus(roomId, 'pending')`.
 */
export const getParticipantsByStatus = async (roomId: string, status: ParticipantStatus) => {
  return supabase
    .from('participants')
    .select('*')
    .eq('room_id', roomId)
    .eq('status', status)
    .order('joined_at', { ascending: true })
}

export const getParticipantById = async (participantId: string) => {
  return supabase
    .from('participants')
    .select('*')
    .eq('id', participantId)
    .single()
}

/**
 * Looks up an existing claim on a display name. The status comes back so the
 * caller can tell "someone else is using this name" apart from "my own earlier
 * request is still waiting for the Host".
 */
export const getParticipantByRoomAndName = async (roomId: string, displayName: string) => {
  return supabase
    .from('participants')
    .select('id, status, is_host')
    .eq('room_id', roomId)
    .eq('display_name', displayName)
    .maybeSingle()
}

/**
 * Only approved members are counted: the Host role is granted to the first
 * *approved* participant, so a pending or rejected row can never steal it.
 */
export const countParticipantsByRoomId = async (roomId: string) => {
  return supabase
    .from('participants')
    .select('id')
    .eq('room_id', roomId)
    .eq('status', 'approved')
}

export const createParticipant = async ({
  room_id,
  display_name,
  is_host,
  status = 'approved',
}: {
  room_id: string
  display_name: string
  is_host: boolean
  status?: ParticipantStatus
}) => {
  return supabase
    .from('participants')
    .insert({ room_id, display_name, is_host, status })
    .select()
    .single()
}

/** The Host pressed Approve: the member may now load the room. */
export const approveParticipant = async (participantId: string) => {
  return supabase
    .from('participants')
    .update({ status: 'approved', last_seen_at: new Date().toISOString() })
    .eq('id', participantId)
}

/**
 * The Host pressed Reject. The row is kept as 'rejected' rather than deleted so
 * the display name stays reserved and the person can request to join again.
 */
export const rejectParticipant = async (participantId: string) => {
  return supabase
    .from('participants')
    .update({ status: 'rejected' })
    .eq('id', participantId)
}

/** Re-open a declined request — the person presses “Request to join again”. */
export const resubmitJoinRequest = async (participantId: string) => {
  return supabase
    .from('participants')
    .update({ status: 'pending', joined_at: new Date().toISOString() })
    .eq('id', participantId)
}

/** Withdraw a join request: the row is removed so the name is free again. */
export const removeParticipant = async (participantId: string) => {
  return supabase
    .from('participants')
    .delete()
    .eq('id', participantId)
}

export const updateParticipantName = async (participantId: string, displayName: string) => {
  return supabase
    .from('participants')
    .update({ display_name: displayName })
    .eq('id', participantId)
}

/**
 * Lets a waiting participant move into the room the moment the Host decides,
 * without polling. The filter is scoped to that single row, so no information
 * about other people is delivered to a participant who is not approved yet.
 */
export const subscribeToParticipantStatus = (
  participantId: string,
  onStatusChange: (payload: any) => void,
) => {
  return supabase.channel(`participant-status:${participantId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'participants',
        filter: `id=eq.${participantId}`,
      },
      onStatusChange,
    )
    .subscribe((status) => {
      console.log('Participant status subscription status:', status)
    })
}

export const unsubscribeFromParticipantStatus = (channel: any) => {
  supabase.removeChannel(channel)
}
