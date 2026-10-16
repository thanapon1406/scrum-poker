import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SessionSummary from '@/components/SessionSummary'
import { getRevealedTopicsWithVotes } from '@/services/topics.service'
import { stubAlert, stubClipboard, stubWindowOpen } from '../../helpers/stubs'

jest.mock('@/services/topics.service')

const mockedGetRevealedTopicsWithVotes = jest.mocked(getRevealedTopicsWithVotes)

// Shape returned by getRevealedTopicsWithVotes: topics with embedded votes
const aSummaryTopic = (overrides: Record<string, any> = {}) => ({
  id: 'topic-1',
  room_id: 'room-1',
  title: 'User Login',
  description: null as string | null,
  is_active: false,
  is_revealed: true,
  average_score: 5,
  created_at: '2024-01-15T10:00:00.000Z',
  timer_enabled: false,
  timer_seconds: null,
  discussion_started_at: '2024-01-15T10:00:00.000Z',
  completed_at: '2024-01-15T10:04:12.000Z',
  discussion_duration_seconds: 252,
  is_overtime: false,
  votes: [
    { participant: { display_name: 'Alex' }, vote_value: '5' },
    { participant: { display_name: 'Sam' }, vote_value: '8' },
  ],
  ...overrides,
})

function renderSummary(overrides: { isOpen?: boolean; onClose?: jest.Mock } = {}) {
  const props = {
    roomId: 'room-1',
    isOpen: true,
    onClose: jest.fn(),
    ...overrides,
  }
  const view = render(<SessionSummary roomId={props.roomId} isOpen={props.isOpen} onClose={props.onClose} />)
  return { ...view, props }
}

beforeEach(() => {
  mockedGetRevealedTopicsWithVotes.mockReset()
})

describe('SessionSummary', () => {
  it('TC-PLAN123: renders nothing while closed', () => {
    const { container } = renderSummary({ isOpen: false })

    expect(container).toBeEmptyDOMElement()
    expect(mockedGetRevealedTopicsWithVotes).not.toHaveBeenCalled()
  })

  it('TC-PLAN124: shows a loading state while fetching', () => {
    mockedGetRevealedTopicsWithVotes.mockReturnValue(new Promise(() => {}) as any)

    renderSummary()

    expect(screen.getByText('Loading summary...')).toBeInTheDocument()
  })

  it('TC-PLAN125: shows an empty state when no topics were completed', async () => {
    mockedGetRevealedTopicsWithVotes.mockResolvedValue({ data: [], error: null } as any)

    renderSummary()

    expect(await screen.findByText('No completed topics yet.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Copy to Clipboard/ })).not.toBeInTheDocument()
  })

  it('TC-PLAN126: shows an empty state when the query fails', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    mockedGetRevealedTopicsWithVotes.mockResolvedValue({
      data: null,
      error: { message: 'boom' },
    } as any)

    renderSummary()

    expect(await screen.findByText('No completed topics yet.')).toBeInTheDocument()
    consoleSpy.mockRestore()
  })

  it('TC-PLAN127: renders every revealed topic with its result, duration and votes', async () => {
    mockedGetRevealedTopicsWithVotes.mockResolvedValue({
      data: [aSummaryTopic(), aSummaryTopic({ id: 'topic-2', title: 'Payments' })],
      error: null,
    } as any)

    renderSummary()

    expect(await screen.findByText(/User Login/)).toBeInTheDocument()
    expect(screen.getByText(/Payments/)).toBeInTheDocument()
    expect(screen.getAllByText('Result')).toHaveLength(2)
    expect(screen.getAllByText('Discussion time: 4m 12s')).toHaveLength(2)
    expect(screen.getAllByText('Alex')).toHaveLength(2)
    expect(screen.getAllByText('Sam')).toHaveLength(2)
  })

  it('TC-PLAN128: flags overtime topics in the list', async () => {
    mockedGetRevealedTopicsWithVotes.mockResolvedValue({
      data: [aSummaryTopic({ is_overtime: true })],
      error: null,
    } as any)

    renderSummary()

    expect(await screen.findByText('Overtime')).toBeInTheDocument()
  })

  it('TC-PLAN129: copies a text summary of every topic to the clipboard', async () => {
    mockedGetRevealedTopicsWithVotes.mockResolvedValue({
      data: [aSummaryTopic({ description: 'Chose OAuth' })],
      error: null,
    } as any)
    const { writeText } = stubClipboard()
    const alert = stubAlert()

    renderSummary()
    await screen.findByText(/User Login/)

    // user-event replaces navigator.clipboard with its own stub during clicks,
    // so use fireEvent to keep our clipboard mock in place
    fireEvent.click(screen.getByRole('button', { name: /Copy to Clipboard/ }))

    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1)
    })
    const summary = writeText.mock.calls[0][0]
    expect(summary).toContain('Planning Poker Session Summary')
    expect(summary).toContain('User Login')
    expect(summary).toContain('Chose OAuth')
    expect(summary).toContain('Alex: 5')
    expect(summary).toContain('Sam: 8')
    expect(summary).toContain('Final Result: 5')
    expect(alert).toHaveBeenCalledWith('Summary copied to clipboard!')
    alert.mockRestore()
  })

  it('TC-PLAN130: prints the summary in a new window', async () => {
    mockedGetRevealedTopicsWithVotes.mockResolvedValue({
      data: [aSummaryTopic()],
      error: null,
    } as any)
    const { openedWindow } = stubWindowOpen()

    renderSummary()
    await screen.findByText(/User Login/)

    // The print window gets written to immediately and printed on a timer.
    // fireEvent keeps the interaction synchronous under fake timers.
    jest.useFakeTimers()
    fireEvent.click(screen.getByRole('button', { name: /Print/ }))
    expect(openedWindow.document.write).toHaveBeenCalledWith(expect.stringContaining('User Login'))
    jest.advanceTimersByTime(300)
    expect(openedWindow.print).toHaveBeenCalledTimes(1)
    expect(openedWindow.close).toHaveBeenCalledTimes(1)
    jest.useRealTimers()
  })

  it('TC-PLAN131: closes when the close action is used', async () => {
    mockedGetRevealedTopicsWithVotes.mockResolvedValue({
      data: [aSummaryTopic()],
      error: null,
    } as any)
    const user = userEvent.setup()
    const { props } = renderSummary()

    await screen.findByText(/User Login/)

    await user.click(screen.getAllByRole('button', { name: 'Close' })[0])

    expect(props.onClose).toHaveBeenCalledTimes(1)
  })
})
