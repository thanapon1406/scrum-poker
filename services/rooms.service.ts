import { supabase } from '@/lib/supabase'

export const createRoom = async (inviteCode: string, requireApproval = false) => {
  return supabase
    .from('rooms')
    .insert({ invite_code: inviteCode, require_approval: requireApproval })
    .select()
    .single()
}

export const getRoomByInviteCode = async (inviteCode: string) => {
  return supabase
    .from('rooms')
    .select('*')
    .eq('invite_code', inviteCode.toUpperCase())
    .single()
}

/**
 * Host turns the join-approval mode on or off while the session is running.
 * Turning it on only affects people who join afterwards; existing members keep
 * their 'approved' status.
 */
export const setRoomRequireApproval = async (roomId: string, requireApproval: boolean) => {
  return supabase
    .from('rooms')
    .update({ require_approval: requireApproval })
    .eq('id', roomId)
}

export const subscribeToRoomEvents = (
  roomId: string,
  onParticipantChange: (payload: any) => void,
  onTopicChange: (payload: any) => void,
  onVoteChange: (payload: any) => void
) => {
  return supabase.channel(`room:${roomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'participants',
        filter: `room_id=eq.${roomId}`,
      },
      onParticipantChange
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'topics',
        filter: `room_id=eq.${roomId}`,
      },
      onTopicChange
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'votes',
        // Room scope (migration 007): without this, vote INSERTs from every
        // room on the project reach this client, values included.
        filter: `room_id=eq.${roomId}`,
      },
      onVoteChange
    )
    .subscribe((status) => {
      console.log('Subscription status:', status)
    })
}

export const unsubscribeFromRoomEvents = (channel: any) => {
  supabase.removeChannel(channel)
}
