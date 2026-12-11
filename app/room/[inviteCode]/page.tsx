'use client'

import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  getRoomByInviteCode,
  setRoomRequireApproval,
  subscribeToRoomEvents,
  unsubscribeFromRoomEvents,
} from '@/services/rooms.service'
import {
  approveParticipant,
  countParticipantsByRoomId,
  createParticipant,
  getParticipantById,
  getParticipantByRoomAndName,
  getParticipantsByRoomId,
  rejectParticipant,
  removeParticipant,
  resubmitJoinRequest,
  subscribeToParticipantStatus,
  unsubscribeFromParticipantStatus,
} from '@/services/participants.service'
import { getTopicsByRoomId, updateTopic, deactivateAllTopics } from '@/services/topics.service'
import {
  createVote,
  deleteVotesByTopicId,
  getOwnVote,
  getVoteFlags,
  getVotesByTopicId,
  updateVote,
} from '@/services/votes.service'
import { calculateAverage } from '@/lib/utils'
import {
  canEnterRoom,
  ParticipantStatus,
  Room,
  Participant,
  Topic,
  Vote,
  VoteValue,
  VOTE_VALUES,
  VoteWithParticipant,
} from '@/types'
import RoomHeader from '@/components/RoomHeader'
import ParticipantList from '@/components/ParticipantList'
import TopicManager from '@/components/TopicManager'
import VotingCard from '@/components/VotingCard'
import ResultsPanel from '@/components/ResultsPanel'
import HostControls from '@/components/HostControls'
import AccessControlPanel from '@/components/AccessControlPanel'
import SessionSummary from '@/components/SessionSummary'
import { formatDuration } from '@/lib/utils'

/** Where this browser stands in the Host-Approval flow. */
type JoinRequestState = 'none' | 'pending' | 'rejected'

export default function RoomPage() {
  const params = useParams()
  const router = useRouter()
  const inviteCode = params.inviteCode as string

  // State
  const [room, setRoom] = useState<Room | null>(null)
  const [currentUser, setCurrentUser] = useState<Participant | null>(null)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [topics, setTopics] = useState<Topic[]>([])
  const [activeTopic, setActiveTopic] = useState<Topic | null>(null)
  const [votes, setVotes] = useState<Vote[]>([])
  const [selectedVote, setSelectedVote] = useState<VoteValue | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const overtimeFlaggedRef = useRef<string | null>(null)
  
  const [displayName, setDisplayName] = useState('')
  const [isJoining, setIsJoining] = useState(false)
  const [hasJoined, setHasJoined] = useState(false)
  const [isObserver, setIsObserver] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showSummary, setShowSummary] = useState(false)

  // Host-Approval mode state
  const [joinRequest, setJoinRequest] = useState<JoinRequestState>('none')
  const [isTogglingApproval, setIsTogglingApproval] = useState(false)
  const [updatingParticipantId, setUpdatingParticipantId] = useState<string | null>(null)

  useEffect(() => {
    if (!activeTopic?.discussion_started_at || activeTopic.is_revealed || !activeTopic.timer_enabled) {
      return
    }

    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [activeTopic?.discussion_started_at, activeTopic?.is_revealed, activeTopic?.timer_enabled, activeTopic?.id])

  useEffect(() => {
    if (!activeTopic?.id || overtimeFlaggedRef.current !== activeTopic.id) {
      overtimeFlaggedRef.current = null
    }
  }, [activeTopic?.id])

  useEffect(() => {
    if (
      !activeTopic ||
      activeTopic.is_revealed ||
      activeTopic.is_overtime ||
      !activeTopic.timer_enabled ||
      activeTopic.timer_seconds === null ||
      !activeTopic.discussion_started_at
    ) {
      return
    }

    const elapsedSeconds = Math.max(
      0,
      Math.round((now - new Date(activeTopic.discussion_started_at).getTime()) / 1000),
    )
    const remainingSeconds = activeTopic.timer_seconds - elapsedSeconds

    if (remainingSeconds > 0 || overtimeFlaggedRef.current === activeTopic.id) {
      return
    }

    overtimeFlaggedRef.current = activeTopic.id

    const flagOvertime = async () => {
      try {
        await updateTopic(activeTopic.id, { is_overtime: true })
      } catch (error) {
        overtimeFlaggedRef.current = null
        console.error('Error flagging overtime:', error)
      }
    }

    flagOvertime()
  }, [activeTopic, now])

  // Load room data
  const loadRoom = async () => {
    try {
      const { data, error } = await getRoomByInviteCode(inviteCode)

      if (error || !data) {
        setError('Room not found')
        return
      }

      setRoom(data)
      
      // Load participants immediately after room is loaded
      const { data: participantsData } = await getParticipantsByRoomId(data.id)

      if (participantsData) setParticipants(participantsData)
    } catch (err) {
      console.error('Error loading room:', err)
      setError('Failed to load room')
    } finally {
      setLoading(false)
    }
  }

  const loadParticipants = async () => {
    if (!room) return

    const { data } = await getParticipantsByRoomId(room.id)

    if (data) setParticipants(data)
  }

  const loadTopics = async () => {
    if (!room) return

    const { data } = await getTopicsByRoomId(room.id)

    if (data) {
      console.log('Loaded topics:', data)
      setTopics(data)
      const active = data.find((t: any) => t.is_active)
      console.log('Active topic:', active)
      setActiveTopic(active || null)
      if (active) loadVotes(active.id, !!active.is_revealed)
    }
  }

  /**
   * Loads what the board needs for one round. The shape of the request depends on
   * whether the round has been revealed: before the reveal the client asks only for
   * the participation flags and its own card, so another participant's score never
   * enters a response body (FR-26, proposal dimension 2). After the reveal the full
   * round is fetched because every value is now public by design.
   */
  const loadVotes = async (topicId: string, revealed: boolean) => {
    if (revealed) {
      const { data } = await getVotesByTopicId(topicId)
      if (data) setVotes(data as any)
      return
    }

    const [flagResult, ownResult] = await Promise.all([
      getVoteFlags(topicId),
      currentUser ? getOwnVote(topicId, currentUser.id) : Promise.resolve({ data: null }),
    ])

    const ownRow = ((ownResult as any)?.data ?? null) as { id: string; vote_value: string } | null
    const flags = ((flagResult as any)?.data ?? []) as { participant_id: string }[]
    setVotes(
      flags.map((f) =>
        f.participant_id === currentUser?.id
          ? {
              participant_id: f.participant_id,
              id: ownRow?.id,
              vote_value: ownRow?.vote_value ?? null,
            }
          : { participant_id: f.participant_id, vote_value: null },
      ) as any,
    )
  }

  // Restore participant from localStorage
  const restoreParticipant = async (participantId: string) => {
    try {
      const { data, error } = await getParticipantById(participantId)

      if (data && !error) {
        setCurrentUser(data)

        // A restored row can still be waiting for (or was refused by) the Host.
        // Nothing about the session is loaded until it is approved.
        if (!canEnterRoom(data)) {
          setJoinRequest(data.status === 'rejected' ? 'rejected' : 'pending')
          return
        }

        setHasJoined(true)
        // Load topics after participant is restored
        if (room) {
          loadTopics()
        }
      } else {
        // Participant not found, clear localStorage
        localStorage.removeItem(`participant_${inviteCode}`)
      }
    } catch (err) {
      console.error('Error restoring participant:', err)
      localStorage.removeItem(`participant_${inviteCode}`)
    }
  }

  // Initialize room and restore participant from localStorage
  useEffect(() => {
    const initializeRoom = async () => {
      await loadRoom()
      
      // Try to restore participant from localStorage after room loads
      const savedParticipantId = localStorage.getItem(`participant_${inviteCode}`)
      if (savedParticipantId) {
        await restoreParticipant(savedParticipantId)
      }
    }
    
    initializeRoom()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inviteCode])

  // Load topics when room changes
  useEffect(() => {
    if (room && hasJoined) {
      loadTopics()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, hasJoined])

  // Set up real-time subscriptions
  useEffect(() => {
    if (!room || !hasJoined) return

    console.log('Setting up real-time subscriptions for room:', room.id)
    
    // Load initial data for observers too
    if (isObserver) {
      loadParticipants()
      loadTopics()
    }

    const channel = subscribeToRoomEvents(
      room.id,
      (payload) => {
        console.log('Participants changed:', payload)
        loadParticipants()
      },
      (payload) => {
        console.log('Topics changed:', payload)
        loadTopics()
        // Clear selected vote when topic changes
        if (payload.eventType === 'UPDATE') {
          setSelectedVote(null)
        }
      },
      (payload) => {
        console.log('Votes changed:', payload)
        if (activeTopic) loadVotes(activeTopic.id, !!activeTopic.is_revealed)
      }
    )

    return () => {
      console.log('Removing real-time subscriptions')
      unsubscribeFromRoomEvents(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room, hasJoined, activeTopic])

  /** Move from the join/waiting screens into the session board. */
  const enterRoom = () => {
    setJoinRequest('none')
    setHasJoined(true)
    loadParticipants()
    loadTopics()
  }

  // Join room
  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault()
    const requestedName = displayName.trim()
    if (!requestedName || !room) return

    setIsJoining(true)
    setError('')

    try {
      // Check if the name is already claimed by an approved member
      const { data: existing } = await getParticipantByRoomAndName(room.id, requestedName)

      if (existing?.status === 'approved') {
        setError('This name is already taken. Please choose another.')
        return
      }

      // A pending or rejected row is this browser's own earlier request, so it is
      // re-opened instead of inserting a duplicate display name.
      if (existing) {
        if (!room.require_approval || existing.is_host) {
          await approveParticipant(existing.id)
        } else {
          await resubmitJoinRequest(existing.id)
        }

        const { data: resumed, error: resumeError } = await getParticipantById(existing.id)

        if (resumeError || !resumed) {
          throw resumeError ?? new Error('Join request not found')
        }

        localStorage.setItem(`participant_${inviteCode}`, resumed.id)
        setCurrentUser(resumed)

        if (canEnterRoom(resumed)) {
          enterRoom()
        } else {
          setJoinRequest(resumed.status === 'rejected' ? 'rejected' : 'pending')
        }
        return
      }

      // Check if this is the first participant (will be host)
      // Query database directly to ensure accurate count
      const { data: existingParticipants, error: countError } = await countParticipantsByRoomId(room.id)

      if (countError) throw countError

      const isHost = !existingParticipants || existingParticipants.length === 0

      // The Host always gets in; everyone else waits when the room is gated.
      const status: ParticipantStatus = room.require_approval && !isHost ? 'pending' : 'approved'

      const { data: newParticipant, error } = await createParticipant({
        room_id: room.id,
        display_name: requestedName,
        is_host: isHost,
        status,
      })

      if (error) throw error

      // Save participant ID to localStorage
      localStorage.setItem(`participant_${inviteCode}`, newParticipant.id)

      setCurrentUser(newParticipant)

      if (canEnterRoom(newParticipant)) {
        enterRoom()
      } else {
        setJoinRequest('pending')
      }
    } catch (err: any) {
      console.error('Error joining room:', err)
      setError('Failed to join room. Please try again.')
    } finally {
      setIsJoining(false)
    }
  }

  // --- Host-Approval mode ---------------------------------------------------

  /**
   * The waiting participant re-reads its own row: the Host may have approved or
   * rejected the request while this screen was open. Realtime drives this and a
   * slow poll covers a dropped socket.
   */
  const refreshJoinRequest = async () => {
    if (!currentUser?.id) return

    try {
      const { data, error } = await getParticipantById(currentUser.id)

      if (error || !data) {
        // The Host removed the request (or the room was cleaned up).
        localStorage.removeItem(`participant_${inviteCode}`)
        setCurrentUser(null)
        setJoinRequest('none')
        return
      }

      setCurrentUser(data)

      if (canEnterRoom(data)) {
        enterRoom()
      } else {
        setJoinRequest(data.status === 'rejected' ? 'rejected' : 'pending')
      }
    } catch (err) {
      console.error('Error refreshing join request:', err)
    }
  }

  useEffect(() => {
    if (joinRequest !== 'pending' || !currentUser?.id) return

    const channel = subscribeToParticipantStatus(currentUser.id, () => {
      refreshJoinRequest()
    })
    const poll = window.setInterval(() => {
      refreshJoinRequest()
    }, 3000)

    return () => {
      window.clearInterval(poll)
      if (channel) unsubscribeFromParticipantStatus(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinRequest, currentUser?.id])

  /** Re-submit a request the Host declined. */
  const handleRequestAgain = async () => {
    if (!currentUser?.id) return

    setIsJoining(true)
    try {
      const { error } = await resubmitJoinRequest(currentUser.id)
      if (error) throw error
      setJoinRequest('pending')
    } catch (err) {
      console.error('Error re-requesting to join:', err)
      setError('Failed to send the request again. Please try again.')
    } finally {
      setIsJoining(false)
    }
  }

  /** Cancel the waiting request and free the display name. */
  const handleCancelJoinRequest = async () => {
    const participantId = currentUser?.id

    setIsJoining(true)
    try {
      if (participantId) await removeParticipant(participantId)
    } catch (err) {
      console.error('Error cancelling join request:', err)
    } finally {
      if (participantId) localStorage.removeItem(`participant_${inviteCode}`)
      setCurrentUser(null)
      setJoinRequest('none')
      setIsJoining(false)
    }
  }

  const handleToggleRequireApproval = async (requireApproval: boolean) => {
    if (!room || !currentUser?.is_host) return

    setIsTogglingApproval(true)
    setError('')
    setRoom({ ...room, require_approval: requireApproval })

    try {
      const { error } = await setRoomRequireApproval(room.id, requireApproval)

      if (error) throw error
    } catch (err) {
      console.error('Error updating room access settings:', err)
      setRoom((current) => (current ? { ...current, require_approval: !requireApproval } : current))
      setError('Failed to change the access setting. Please try again.')
    } finally {
      setIsTogglingApproval(false)
    }
  }

  const handleApproveParticipant = async (participantId: string) => {
    if (!currentUser?.is_host) return

    setUpdatingParticipantId(participantId)
    try {
      const { error } = await approveParticipant(participantId)
      if (error) throw error
      loadParticipants()
    } catch (err) {
      console.error('Error approving participant:', err)
      setError('Failed to approve that request. Please try again.')
    } finally {
      setUpdatingParticipantId(null)
    }
  }

  const handleRejectParticipant = async (participantId: string) => {
    if (!currentUser?.is_host) return

    setUpdatingParticipantId(participantId)
    try {
      const { error } = await rejectParticipant(participantId)
      if (error) throw error
      loadParticipants()
    } catch (err) {
      console.error('Error rejecting participant:', err)
      setError('Failed to reject that request. Please try again.')
    } finally {
      setUpdatingParticipantId(null)
    }
  }

  // Join as Observer (no database save)
  const handleJoinAsObserver = async () => {
    if (!displayName.trim() || !room) return

    // An observer is never stored, so there is nothing for the Host to approve.
    // While the room is gated, the only way in is an approved participant row.
    if (room.require_approval) {
      setError('This session requires Host approval. Observer mode is unavailable.')
      return
    }

    setIsJoining(true)
    setError('')

    try {
      // Create a fake participant object for observer (not saved to DB)
      const observerParticipant = {
        id: 'observer-' + Date.now(),
        room_id: room.id,
        display_name: displayName.trim() + ' (Observer)',
        is_host: false,
        joined_at: new Date().toISOString(),
        last_seen_at: new Date().toISOString()
      }

      setCurrentUser(observerParticipant as Participant)
      setHasJoined(true)
      setIsObserver(true)
      loadParticipants()
      loadTopics()
    } catch (err: any) {
      console.error('Error joining as observer:', err)
      setError('Failed to join as observer. Please try again.')
    } finally {
      setIsJoining(false)
    }
  }

  // Vote
  const handleVote = async (value: VoteValue) => {
    if (!currentUser || !activeTopic || activeTopic.is_revealed || isObserver) return

    try {
      // Check if user already voted
      const existingVote = votes.find((v) => v.participant_id === currentUser.id)

      if (existingVote) {
        // Update vote
        await updateVote(existingVote.id, value)
      } else {
        // Insert new vote
        await createVote({
          topic_id: activeTopic.id,
          participant_id: currentUser.id,
          vote_value: value,
          room_id: room?.id,
        })
      }

      setSelectedVote(value)
      loadVotes(activeTopic.id, !!activeTopic.is_revealed)
    } catch (error) {
      console.error('Error voting:', error)
    }
  }

  // Host actions
  const handleRevealVotes = async () => {
    if (!activeTopic || !currentUser?.is_host) return

    try {
      // Read the round from the server rather than from local state: before the
      // reveal the client only holds participation flags and its own card, so this
      // is the first moment the values exist on this machine at all.
      const { data: round } = await getVotesByTopicId(activeTopic.id)
      const average = calculateAverage(((round ?? []) as any[]).map((v) => v.vote_value))
      const startedAt = activeTopic.discussion_started_at ?? activeTopic.created_at
      const durationSeconds = startedAt
        ? Math.max(0, Math.round((Date.now() - new Date(startedAt).getTime()) / 1000))
        : null

      await updateTopic(activeTopic.id, {
        is_revealed: true,
        average_score: average,
        completed_at: new Date().toISOString(),
        discussion_duration_seconds: durationSeconds,
      })

      loadVotes(activeTopic.id, true)
      loadTopics()
    } catch (error) {
      console.error('Error revealing votes:', error)
    }
  }

  const handleResetVotes = async () => {
    if (!activeTopic || !currentUser?.is_host) return

    try {
      await deleteVotesByTopicId(activeTopic.id)

      await updateTopic(activeTopic.id, {
        is_revealed: false,
        average_score: null,
        completed_at: null,
        discussion_started_at: new Date().toISOString(),
        discussion_duration_seconds: null,
        is_overtime: false,
      })

      setSelectedVote(null)
      loadVotes(activeTopic.id, !!activeTopic.is_revealed)
      loadTopics()
    } catch (error) {
      console.error('Error resetting votes:', error)
    }
  }

  const handleTopicSelected = async (topicId: string) => {
    if (!currentUser?.is_host || !room) return
    if (topicId === activeTopic?.id) return

    const selectedTopic = topics.find((topic) => topic.id === topicId)
    if (!selectedTopic) return

    console.log('Host selecting topic:', topicId)

    try {
      const previousActiveTopic = activeTopic

      // Deactivate all topics
      const { error: deactivateError } = await deactivateAllTopics(room.id)

      if (deactivateError) {
        console.error('Error deactivating topics:', deactivateError)
        throw deactivateError
      }

      if (previousActiveTopic && previousActiveTopic.id !== selectedTopic.id && !previousActiveTopic.is_revealed) {
        const { error: resetError } = await updateTopic(previousActiveTopic.id, {
          discussion_started_at: null,
          discussion_duration_seconds: null,
          is_overtime: false,
          average_score: null,
          completed_at: null,
        })

        if (resetError) {
          console.error('Error resetting previous topic timer:', resetError)
          throw resetError
        }
      }

      // Activate selected topic
      const selectedUpdate = selectedTopic.is_revealed
        ? { is_active: true }
        : {
            is_active: true,
            discussion_started_at: new Date().toISOString(),
            discussion_duration_seconds: null,
            is_revealed: false,
            completed_at: null,
            average_score: null,
            is_overtime: false,
          }

      const { error: activateError } = await updateTopic(topicId, selectedUpdate)

      if (activateError) {
        console.error('Error activating topic:', activateError)
        throw activateError
      }

      console.log('Topic selection completed successfully')
      setSelectedVote(null)
      loadTopics()
    } catch (error) {
      console.error('Error selecting topic:', error)
    }
  }

  const handleLeaveRoom = () => {
    // Clear participant from localStorage
    localStorage.removeItem(`participant_${inviteCode}`)
    router.push('/')
  }

  // Rows are only used after approval, so the waiting screens never receive them.
  // `status` is absent on rows written before migration 006, which count as approved.
  const roster = participants.filter((p) => canEnterRoom(p))
  const pendingParticipants = participants.filter((p) => p.status === 'pending')
  const requireApproval = room?.require_approval ?? false

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading room...</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error && !room) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card max-w-md w-full text-center">
          <div className="text-6xl mb-4">😕</div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">
            Room Not Found
          </h1>
          <p className="text-slate-600 mb-6">{error}</p>
          <button onClick={() => router.push('/')} className="btn-primary">
            Go Home
          </button>
        </div>
      </div>
    )
  }

  // Waiting screen: the Host decides, this browser only sees its own row
  if (joinRequest === 'pending') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card max-w-md w-full text-center">
          <div className="text-6xl mb-4">⏳</div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Waiting for approval</h1>
          <p className="text-slate-600 mb-2">
            Your request for{' '}
            <span className="font-semibold text-slate-900">
              {currentUser?.display_name}
            </span>{' '}
            was sent to the Host of room{' '}
            <code className="font-mono font-bold text-primary-600">{inviteCode}</code>
          </p>
          <p className="text-sm text-slate-500 mb-6">
            You will enter the session automatically once the Host approves you. Keep this
            tab open — the voting board is hidden until then.
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4 text-left">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleRequestAgain}
              disabled={isJoining}
              className="btn-primary w-full py-3"
            >
              {isJoining ? 'Sending...' : '📨 Send the request again'}
            </button>
            <button
              onClick={handleCancelJoinRequest}
              disabled={isJoining}
              className="w-full py-3 px-4 border-2 border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel request
            </button>
          </div>
        </div>
      </div>
    )
  }

  // The Host declined this request
  if (joinRequest === 'rejected') {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card max-w-md w-full text-center">
          <div className="text-6xl mb-4">🚫</div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Request not approved</h1>
          <p className="text-slate-600 mb-6">
            The Host did not allow{' '}
            <span className="font-semibold text-slate-900">
              {currentUser?.display_name}
            </span>{' '}
            to join room <code className="font-mono font-bold text-primary-600">{inviteCode}</code>.
            You can ask again or leave.
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm mb-4 text-left">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleRequestAgain}
              disabled={isJoining}
              className="btn-primary w-full py-3"
            >
              {isJoining ? 'Sending...' : '📨 Request to join again'}
            </button>
            <button onClick={handleLeaveRoom} className="btn-secondary w-full py-3">
              Leave
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Join screen
  if (!hasJoined) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="card max-w-md w-full">
          <h1 className="text-2xl font-bold text-slate-900 mb-2 text-center">
            Join Planning Poker
          </h1>
          <p className="text-slate-600 mb-6 text-center">
            Room Code: <code className="font-mono font-bold text-primary-600">{inviteCode}</code>
          </p>

          {requireApproval && (
            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-xs text-amber-800">
                <strong>Host approval required:</strong> the Host of this session must let you
                in before you can see the topics or vote. You will wait on a “Pending” screen
                right after you join.
              </p>
            </div>
          )}

          <form onSubmit={handleJoinRoom} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your Display Name
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g., John Doe"
                className="input"
                maxLength={50}
                autoFocus
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <button
                type="submit"
                disabled={isJoining || !displayName.trim()}
                className="btn-primary w-full py-3"
              >
                {isJoining
                  ? 'Joining...'
                  : requireApproval
                    ? '👤 Request to Join'
                    : '👤 Join as Participant'}
              </button>
              
              <button
                type="button"
                onClick={handleJoinAsObserver}
                disabled={isJoining || !displayName.trim() || requireApproval}
                title={requireApproval ? 'Unavailable while Host approval is required' : undefined}
                className="w-full py-3 px-4 border-2 border-slate-300 text-slate-700 font-medium rounded-lg hover:bg-slate-50 hover:border-slate-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isJoining ? 'Joining...' : '👁️ Join as Observer (View Only)'}
              </button>
            </div>
          </form>

          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-800">
              <strong>Observer mode:</strong> You can see everything but cannot vote or take
              actions. Perfect for stakeholders or managers who want to watch the session.
              {requireApproval && ' Disabled while this session requires Host approval.'}
            </p>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-200 text-center">
            <p className="text-sm text-slate-500 mb-3">
              {roster.length === 0
                ? 'Be the first to join!'
                : `${roster.length} ${
                    roster.length === 1 ? 'person' : 'people'
                  } already in room`}
            </p>
            <button onClick={() => router.push('/')} className="text-sm text-primary-600 hover:text-primary-700">
              ← Back to Home
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Main room interface
  const votedParticipantIds = new Set(votes.map((v) => v.participant_id))
  const votesWithParticipants: VoteWithParticipant[] = votes.map((vote: any) => ({
    ...vote,
    participant: vote.participant || participants.find((p) => p.id === vote.participant_id)!,
  }))

  const myVote = votes.find((v) => v.participant_id === currentUser?.id)
  const currentVoteValue = myVote?.vote_value as VoteValue | undefined

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <RoomHeader
          inviteCode={inviteCode}
          roomId={room!.id}
          isHost={currentUser?.is_host || false}
          isObserver={isObserver}
          displayName={currentUser?.display_name || ''}
          onLeave={() => router.push('/')}
        />

        {error && (
          <div
            role="alert"
            className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-start justify-between gap-3"
          >
            <span>{error}</span>
            <button
              onClick={() => setError('')}
              aria-label="Dismiss message"
              className="text-red-500 hover:text-red-700 font-bold shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Participants & Topics */}
          <div className="space-y-6">
            {currentUser?.is_host && (
              <AccessControlPanel
                requireApproval={requireApproval}
                pendingParticipants={pendingParticipants}
                isToggling={isTogglingApproval}
                isUpdatingId={updatingParticipantId}
                onToggleApproval={handleToggleRequireApproval}
                onApprove={handleApproveParticipant}
                onReject={handleRejectParticipant}
              />
            )}

            <ParticipantList
              participants={roster}
              votedParticipantIds={votedParticipantIds}
              currentUserId={currentUser?.id}
              onParticipantUpdated={loadParticipants}
            />

            <TopicManager
              roomId={room!.id}
              topics={topics}
              activeTopic={activeTopic}
              isHost={currentUser?.is_host || false}
              onTopicCreated={loadTopics}
              onTopicSelected={handleTopicSelected}
            />
          </div>

          {/* Middle Column - Voting */}
          <div className="lg:col-span-2 space-y-6">
            {/* Current Topic */}
            {activeTopic ? (
              <div className="card">

                {/* Voting Cards */}
                {!activeTopic.is_revealed && (
                  <div>
                    <div className="mb-4 flex items-center justify-between gap-3">
                      <h3 className="text-lg font-semibold text-slate-700">
                        {isObserver ? 'Waiting for Votes (Observer Mode)' : 'Cast Your Vote'}
                      </h3>
                      {activeTopic.timer_enabled && activeTopic.discussion_started_at && activeTopic.timer_seconds !== null && (
                        (() => {
                          const elapsedSeconds = Math.max(
                            0,
                            Math.round((now - new Date(activeTopic.discussion_started_at).getTime()) / 1000),
                          )
                          const remainingSeconds = Math.max(0, activeTopic.timer_seconds - elapsedSeconds)
                          const isExpired = remainingSeconds === 0 || activeTopic.is_overtime

                          return (
                            <div className={`rounded-full px-3 py-1 text-xs font-semibold ${
                              isExpired
                                ? 'border border-red-200 bg-red-50 text-red-700'
                                : 'border border-primary-200 bg-primary-50 text-primary-700'
                            }`}>
                              {isExpired ? 'Overtime' : 'Countdown'}: {formatDuration(remainingSeconds)}
                            </div>
                          )
                        })()
                      )}
                    </div>
                    {isObserver ? (
                      <div className="text-center py-8 bg-blue-50 border border-blue-200 rounded-lg">
                        <div className="text-4xl mb-3">👁️</div>
                        <p className="text-blue-800 font-medium">Observer Mode</p>
                        <p className="text-sm text-blue-600 mt-1">
                          You can watch the voting but cannot participate
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-5 md:grid-cols-10 gap-3">
                        {VOTE_VALUES.map((value) => (
                          <VotingCard
                            key={value}
                            value={value}
                            isSelected={currentVoteValue === value}
                            isDisabled={activeTopic.is_revealed}
                            onClick={() => handleVote(value)}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Results */}
                {activeTopic.is_revealed && (
                  <ResultsPanel
                    votes={votesWithParticipants}
                    averageScore={activeTopic.average_score}
                    isRevealed={activeTopic.is_revealed}
                    topic={activeTopic}
                    isHost={currentUser?.is_host || false}
                    onTopicUpdated={loadTopics}
                  />
                )}

                {/* Waiting state */}
                {!activeTopic.is_revealed && votes.length === 0 && (
                  <div className="text-center py-12 mt-6 bg-slate-50 rounded-lg">
                    <p className="text-slate-500">
                      Waiting for participants to vote...
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="card text-center py-12">
                <div className="text-6xl mb-4">🃏</div>
                <p className="text-xl text-slate-600">
                  {currentUser?.is_host
                    ? 'Create a topic to start estimating'
                    : 'Waiting for host to select a topic...'}
                </p>
              </div>
            )}

            {/* Host Controls */}
            {currentUser?.is_host && (
              <HostControls
                hasActiveTopic={!!activeTopic}
                isRevealed={activeTopic?.is_revealed || false}
                hasVotes={votes.length > 0}
                onReveal={handleRevealVotes}
                onReset={handleResetVotes}
              />
            )}

            {/* Session Summary Button */}
            {currentUser?.is_host && topics.some(t => t.is_revealed) && (
              <div className="mt-4">
                <button
                  onClick={() => setShowSummary(true)}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-lg shadow-lg transition-all duration-200 hover:shadow-xl"
                >
                  📊 View Session Summary
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Session Summary Modal */}
      <SessionSummary
        isOpen={showSummary}
        onClose={() => setShowSummary(false)}
        roomId={room!.id}
      />
    </div>
  )
}
