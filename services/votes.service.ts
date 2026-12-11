import { supabase } from '@/lib/supabase'

/**
 * Full round read: every value with its participant. Only call this once the
 * topic has been revealed -- before that, use getVoteFlags/getOwnVote so that
 * other people's scores never cross the wire (FR-26, proposal dimension 2).
 */
export const getVotesByTopicId = async (topicId: string) => {
  return supabase
    .from('votes')
    .select(`
      *,
      participant:participants(*)
    `)
    .eq('topic_id', topicId)
}

export const createVote = async (data: {
  topic_id: string
  participant_id: string
  vote_value: string
  room_id?: string
}) => {
  return supabase
    .from('votes')
    .insert(data)
}

export const updateVote = async (voteId: string, value: string) => {
  return supabase
    .from('votes')
    .update({ vote_value: value })
    .eq('id', voteId)
}

/**
 * Pre-reveal read: who has voted, and nothing else. `vote_value` is deliberately
 * absent from the select list so the response body cannot contain it.
 */
export const getVoteFlags = async (topicId: string) => {
  return supabase
    .from('votes')
    .select('participant_id')
    .eq('topic_id', topicId)
}

/** The viewer's own row, which the viewer is always allowed to read. */
export const getOwnVote = async (topicId: string, participantId: string) => {
  return supabase
    .from('votes')
    .select('id, vote_value')
    .eq('topic_id', topicId)
    .eq('participant_id', participantId)
    .maybeSingle()
}

export const deleteVotesByTopicId = async (topicId: string) => {
  return supabase
    .from('votes')
    .delete()
    .eq('topic_id', topicId)
}
