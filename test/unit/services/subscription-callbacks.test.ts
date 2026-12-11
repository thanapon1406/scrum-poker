import { supabaseMock } from '@/lib/__mocks__/supabase'
import { subscribeToRoomEvents } from '@/services/rooms.service'
import { subscribeToParticipantStatus } from '@/services/participants.service'

jest.mock('@/lib/supabase')

/**
 * TC-PLAN221/222 exercise the channel `subscribe` callbacks that the service
 * modules pass to supabase-js. They are tiny (they log the connection state),
 * but they are the only place the transport state is surfaced, so a broken
 * callback would otherwise stay invisible in coverage.
 */
function lastSubscribeCallback(): (status: string) => void {
  const factory = supabaseMock.channel as unknown as jest.Mock
  const results = factory.mock.results
  const channel = results[results.length - 1].value
  const subscribe = channel.subscribe as jest.Mock
  const calls = subscribe.mock.calls
  return calls[calls.length - 1][0]
}

let logSpy: jest.SpyInstance

beforeEach(() => {
  supabaseMock.reset()
  logSpy = jest.spyOn(console, 'log').mockImplementation(() => {})
})

afterEach(() => {
  logSpy.mockRestore()
})

describe('realtime subscription state callbacks', () => {
  it('TC-PLAN221: room channel reports every connection state without throwing', () => {
    const onChange = jest.fn()
    subscribeToRoomEvents('room-1', onChange, onChange, onChange)

    const onStatus = lastSubscribeCallback()
    expect(() => onStatus('SUBSCRIBED')).not.toThrow()
    expect(() => onStatus('TIMED OUT')).not.toThrow()
    expect(() => onStatus('CLOSED')).not.toThrow()

    expect(logSpy).toHaveBeenCalledWith('Subscription status:', 'SUBSCRIBED')
    expect(supabaseMock.channel).toHaveBeenCalledWith('room:room-1')
  })

  it('TC-PLAN222: participant status channel is row-scoped and logs its state', () => {
    const onStatusChange = jest.fn()
    subscribeToParticipantStatus('participant-9', onStatusChange)

    lastSubscribeCallback()('SUBSCRIBED')

    expect(supabaseMock.channel).toHaveBeenCalledWith('participant-status:participant-9')
    expect(logSpy).toHaveBeenCalledWith(
      'Participant status subscription status:',
      'SUBSCRIBED',
    )
  })
})
