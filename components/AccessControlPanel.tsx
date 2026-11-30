'use client'

import clsx from 'clsx'
import { Participant } from '@/types'

interface AccessControlPanelProps {
  /** Current value of rooms.require_approval */
  requireApproval: boolean
  /** Participants whose join request is waiting for the Host */
  pendingParticipants: Participant[]
  isToggling?: boolean
  isUpdatingId?: string | null
  onToggleApproval: (next: boolean) => void
  onApprove: (participantId: string) => void
  onReject: (participantId: string) => void
}

/**
 * Host-only card for the Host-Approval mode: turn the gate on/off and decide on
 * join requests. A waiting participant never sees this panel — the person only
 * sees the "waiting for approval" screen rendered by the room page.
 */
export default function AccessControlPanel({
  requireApproval,
  pendingParticipants,
  isToggling = false,
  isUpdatingId = null,
  onToggleApproval,
  onApprove,
  onReject,
}: AccessControlPanelProps) {
  return (
    <div className="card">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-700">Room Access</h2>
          <p className="text-sm text-slate-500 mt-1">
            {requireApproval
              ? 'Approve each person before they can see the session'
              : 'Anyone with the invite link can join immediately'}
          </p>
        </div>
        {requireApproval && pendingParticipants.length > 0 && (
          <span className="inline-flex items-center justify-center min-w-[1.75rem] h-7 px-2 rounded-full bg-amber-100 text-amber-800 text-sm font-semibold">
            {pendingParticipants.length}
          </span>
        )}
      </div>

      <label className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 cursor-pointer">
        <input
          type="checkbox"
          checked={requireApproval}
          disabled={isToggling}
          onChange={(event) => onToggleApproval(event.target.checked)}
          className="mt-1 w-4 h-4 text-primary-600 border-slate-300 rounded focus:ring-primary-500 disabled:opacity-50"
          aria-label="Require host approval to join"
        />
        <span>
          <span className="block text-sm font-medium text-slate-900">Require my approval to join</span>
          <span className="block text-xs text-slate-500 mt-0.5">
            Newcomers wait on a “Pending approval” screen until you approve them.
            {isToggling && ' Saving…'}
          </span>
        </span>
      </label>

      {requireApproval && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-slate-700 mb-2">
            Join requests ({pendingParticipants.length})
          </h3>

          {pendingParticipants.length === 0 ? (
            <p className="text-sm text-slate-500">No one is waiting right now.</p>
          ) : (
            <ul className="space-y-2">
              {pendingParticipants.map((participant) => (
                <li
                  key={participant.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-lg border border-amber-200 bg-amber-50"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-amber-500 text-white flex items-center justify-center font-semibold shrink-0">
                      {participant.display_name.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 truncate">
                        {participant.display_name}
                      </p>
                      <p className="text-xs text-amber-700">Waiting for approval</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => onApprove(participant.id)}
                      disabled={isUpdatingId === participant.id}
                      className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => onReject(participant.id)}
                      disabled={isUpdatingId === participant.id}
                      className={clsx(
                        'px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors',
                        'border-slate-300 text-slate-600 hover:bg-slate-100',
                        'disabled:opacity-50 disabled:cursor-not-allowed',
                      )}
                    >
                      Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
