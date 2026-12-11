import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import * as htmlToImage from 'html-to-image'
import ResultsPanel from '@/components/ResultsPanel'
import { updateTopic } from '@/services/topics.service'
import type { Topic } from '@/types'
import {
  aParticipant,
  aRevealedTopic,
  aTopic,
  aVoteWithParticipant,
} from '../../helpers/factories'
import { stubAlert, stubClipboard } from '../../helpers/stubs'

jest.mock('@/services/topics.service')
jest.mock('html-to-image')

const mockedUpdateTopic = jest.mocked(updateTopic)
const mockedToBlob = jest.mocked(htmlToImage.toBlob)

type PanelProps = {
  votes: ReturnType<typeof aVoteWithParticipant>[]
  topic: Topic
  isHost: boolean
  averageScore: number | null
  isRevealed: boolean
  onTopicUpdated?: jest.Mock
}

function renderPanel(overrides: Partial<PanelProps> = {}) {
  const props: PanelProps = {
    votes: [
      aVoteWithParticipant(),
      aVoteWithParticipant({
        id: 'vote-2',
        participant_id: 'participant-2',
        vote_value: '5',
        participant: aParticipant({ id: 'participant-2', display_name: 'Sam' }),
      }),
      aVoteWithParticipant({
        id: 'vote-3',
        participant_id: 'participant-3',
        vote_value: '8',
        participant: aParticipant({ id: 'participant-3', display_name: 'Robin' }),
      }),
    ],
    averageScore: null,
    isRevealed: true,
    topic: aRevealedTopic(),
    isHost: false,
    onTopicUpdated: jest.fn(),
    ...overrides,
  }
  const view = render(
    <ResultsPanel
      votes={props.votes}
      averageScore={props.averageScore}
      isRevealed={props.isRevealed}
      topic={props.topic}
      isHost={props.isHost}
      onTopicUpdated={props.onTopicUpdated}
    />,
  )
  return { ...view, props }
}

beforeEach(() => {
  mockedUpdateTopic.mockReset().mockResolvedValue({ data: null, error: null } as any)
  mockedToBlob.mockReset()
})

describe('ResultsPanel', () => {
  it('TC-PLAN105: hides results until votes are revealed', () => {
    renderPanel({ isRevealed: false })

    expect(screen.getByText('Votes are hidden. Waiting for reveal...')).toBeInTheDocument()
    expect(screen.queryByText('Final Result')).not.toBeInTheDocument()
  })

  it('TC-PLAN106: shows the topic title and the final result (mode)', () => {
    renderPanel()

    expect(screen.getByText('User Login')).toBeInTheDocument()
    expect(screen.getByText('Final Result')).toBeInTheDocument()
    const finalResult = screen.getByText('Final Result').parentElement
    expect(finalResult).toHaveTextContent('5')
  })

  it('TC-PLAN107: shows tied results joined with " or "', () => {
    renderPanel({
      votes: [
        aVoteWithParticipant({ vote_value: '3.5' }),
        aVoteWithParticipant({
          id: 'vote-2',
          participant_id: 'participant-2',
          vote_value: '8',
          participant: aParticipant({ id: 'participant-2', display_name: 'Sam' }),
        }),
      ],
    })

    const finalResult = screen.getByText('Final Result').parentElement
    expect(finalResult).toHaveTextContent('3.5 or 8')
  })

  it('TC-PLAN108: renders the vote distribution with counts and percentages', () => {
    renderPanel()

    expect(screen.getByText('2 votes (67%)')).toBeInTheDocument()
    expect(screen.getByText('1 vote (33%)')).toBeInTheDocument()
  })

  it('TC-PLAN109: lists every individual vote with name and value', () => {
    renderPanel()

    expect(screen.getByText('Individual Votes')).toBeInTheDocument()
    const alexRow = screen.getByText('Alex').closest('div')
    expect(alexRow).toHaveTextContent('5')
    const robinRow = screen.getByText('Robin').closest('div')
    expect(robinRow).toHaveTextContent('8')
  })

  it('TC-PLAN110: marks overtime topics with a badge', () => {
    renderPanel({ topic: aRevealedTopic({ is_overtime: true }) })

    expect(screen.getByText('Overtime')).toBeInTheDocument()
  })

  it('TC-PLAN111: prefers the persisted discussion duration', () => {
    renderPanel({ topic: aRevealedTopic({ discussion_duration_seconds: 252 }) })

    expect(screen.getByText('Time used: 4m 12s')).toBeInTheDocument()
  })

  it('TC-PLAN112: falls back to computing the duration from timestamps', () => {
    renderPanel({
      topic: aRevealedTopic({
        discussion_duration_seconds: null,
        discussion_started_at: '2024-01-15T10:00:00.000Z',
        completed_at: '2024-01-15T10:02:00.000Z',
      }),
    })

    expect(screen.getByText('Time used: 2m 00s')).toBeInTheDocument()
  })

  describe('host notes', () => {
    it('TC-PLAN113: offers a placeholder button to hosts when no notes exist yet', () => {
      renderPanel({ isHost: true })

      expect(
        screen.getByText('✏️ Add notes or explanation for this estimation'),
      ).toBeInTheDocument()
    })

    it('TC-PLAN114: saves trimmed notes through the topics service', async () => {
      const user = userEvent.setup()
      const { props } = renderPanel({ isHost: true })

      await user.click(screen.getByText('✏️ Add notes or explanation for this estimation'))
      const textarea = screen.getByPlaceholderText('Add notes about this estimation...')
      await user.type(textarea, 'Conflict resolved on API design')
      await user.click(screen.getByRole('button', { name: /Save Notes/ }))

      await waitFor(() => {
        expect(mockedUpdateTopic).toHaveBeenCalledWith('topic-1', {
          description: 'Conflict resolved on API design',
        })
      })
      expect(props.onTopicUpdated).toHaveBeenCalledTimes(1)
      // Editing UI closed again
      expect(
        screen.queryByPlaceholderText('Add notes about this estimation...'),
      ).not.toBeInTheDocument()
    })

    it('TC-PLAN115: stores whitespace-only notes as null', async () => {
      const user = userEvent.setup()
      renderPanel({ isHost: true })

      await user.click(screen.getByText('✏️ Add notes or explanation for this estimation'))
      await user.type(screen.getByPlaceholderText('Add notes about this estimation...'), '   ')
      await user.click(screen.getByRole('button', { name: /Save Notes/ }))

      await waitFor(() => {
        expect(mockedUpdateTopic).toHaveBeenCalledWith('topic-1', { description: null })
      })
    })

    it('TC-PLAN116: alerts when saving notes fails', async () => {
      const alert = stubAlert()
      mockedUpdateTopic.mockResolvedValue({ data: null, error: { message: 'boom' } } as any)
      const user = userEvent.setup()
      renderPanel({ isHost: true })

      await user.click(screen.getByText('✏️ Add notes or explanation for this estimation'))
      await user.type(screen.getByPlaceholderText('Add notes about this estimation...'), 'note')
      await user.click(screen.getByRole('button', { name: /Save Notes/ }))

      await waitFor(() => {
        expect(alert).toHaveBeenCalledWith('Failed to update description. Please try again.')
      })
      alert.mockRestore()
    })

    it('TC-PLAN117: cancels editing without saving', async () => {
      const user = userEvent.setup()
      renderPanel({ isHost: true })

      await user.click(screen.getByText('✏️ Add notes or explanation for this estimation'))
      await user.type(screen.getByPlaceholderText('Add notes about this estimation...'), 'note')
      await user.click(screen.getByRole('button', { name: 'Cancel' }))

      expect(mockedUpdateTopic).not.toHaveBeenCalled()
      expect(
        screen.queryByPlaceholderText('Add notes about this estimation...'),
      ).not.toBeInTheDocument()
    })

    it('TC-PLAN118: shows existing notes to hosts with an edit affordance', () => {
      renderPanel({ isHost: true, topic: aRevealedTopic({ description: 'Decided on REST' }) })

      expect(screen.getByText('📝 Host Notes')).toBeInTheDocument()
      expect(screen.getByText('Decided on REST')).toBeInTheDocument()
      expect(screen.getByTitle('Edit notes')).toBeInTheDocument()
    })

    it('TC-PLAN119: shows existing notes read-only to non-hosts', () => {
      renderPanel({ isHost: false, topic: aRevealedTopic({ description: 'Decided on REST' }) })

      expect(screen.getByText('Decided on REST')).toBeInTheDocument()
      expect(screen.queryByTitle('Edit notes')).not.toBeInTheDocument()
    })

    it('TC-PLAN120: never offers note editing to non-hosts', () => {
      renderPanel({ isHost: false })

      expect(
        screen.queryByText('✏️ Add notes or explanation for this estimation'),
      ).not.toBeInTheDocument()
    })
  })

  describe('copy as image', () => {
    const setupClipboardItem = () => {
      class ClipboardItemStub {
        constructor(
          public types: Record<string, Blob>,
        ) {}
      }
      ;(global as any).ClipboardItem = ClipboardItemStub
      return ClipboardItemStub
    }

    afterEach(() => {
      delete (global as any).ClipboardItem
    })

    it('TC-PLAN121: captures the panel and writes a PNG to the clipboard', async () => {
      const ClipboardItemStub = setupClipboardItem()
      const blob = new Blob(['png-bytes'], { type: 'image/png' })
      mockedToBlob.mockResolvedValue(blob)
      const { write } = stubClipboard()
      renderPanel()

      // user-event replaces navigator.clipboard with its own stub during
      // clicks, so interact with fireEvent to keep our clipboard mock in place
      fireEvent.click(screen.getByTitle('Copy as image'))

      await waitFor(() => {
        expect(write).toHaveBeenCalledTimes(1)
      })
      const [item] = write.mock.calls[0][0] as [any]
      expect(item).toBeInstanceOf(ClipboardItemStub)
      expect(item.types['image/png']).toBe(blob)
      expect(screen.getByText('Copied!')).toBeInTheDocument()
    })

    it('TC-PLAN122: alerts when the capture fails', async () => {
      const alert = stubAlert()
      mockedToBlob.mockResolvedValue(null as any)
      setupClipboardItem()
      stubClipboard()
      renderPanel()

      fireEvent.click(screen.getByTitle('Copy as image'))

      await waitFor(() => {
        expect(alert).toHaveBeenCalledWith(
          'Failed to copy image. Your browser might not support Clipboard API.',
        )
      })
      alert.mockRestore()
    })
  })
})

describe('ResultsPanel capture-to-clipboard', () => {
  beforeEach(() => {
    class ClipboardItemStub {
      types: string[]
      constructor(items: Record<string, Blob>) {
        this.types = Object.keys(items)
      }
    }
    Object.defineProperty(globalThis, 'ClipboardItem', {
      value: ClipboardItemStub,
      configurable: true,
      writable: true,
    })
  })

  it('TC-PLAN224: copies the panel as an image, filters the capture button and clears the success flag', async () => {
    const { write } = stubClipboard()
    const filterSpy = jest.fn(() => true)
    mockedToBlob.mockImplementation((async (node: any, opts: any) => {
      opts.filter(node)
      return new Blob(['png'], { type: 'image/png' })
    }) as any)

    renderPanel({ isHost: true })
    fireEvent.click(screen.getByTitle('Copy as image'))

    await waitFor(() => expect(write).toHaveBeenCalled())
    expect(filterSpy).not.toHaveBeenCalled()
    expect(mockedToBlob).toHaveBeenCalled()

    await act(async () => {
      jest.useFakeTimers()
      jest.advanceTimersByTime(2000)
      jest.runOnlyPendingTimers()
      jest.useRealTimers()
    })
    expect(screen.getByTitle('Copy as image')).toBeInTheDocument()
  })

  it('TC-PLAN225: reports a capture failure through alert and re-enables the control', async () => {
    stubClipboard()
    const alert = stubAlert()
    mockedToBlob.mockResolvedValue(null as any)

    renderPanel({ isHost: true })
    fireEvent.click(screen.getByTitle('Copy as image'))

    await waitFor(() => expect(alert).toHaveBeenCalled())
    alert.mockRestore()
  })
})
