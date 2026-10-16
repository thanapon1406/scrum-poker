import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TopicManager from '@/components/TopicManager'
import { createTopic, deleteTopic } from '@/services/topics.service'
import type { Topic } from '@/types'
import { anActiveTopic, aTopic } from '../../helpers/factories'
import { stubAlert, stubConfirm } from '../../helpers/stubs'

jest.mock('@/services/topics.service')

const mockedCreateTopic = jest.mocked(createTopic)
const mockedDeleteTopic = jest.mocked(deleteTopic)

type ManagerProps = {
  roomId: string
  topics: Topic[]
  activeTopic: Topic | null
  isHost: boolean
  onTopicCreated: jest.Mock
  onTopicSelected: jest.Mock
}

function renderManager(overrides: Partial<ManagerProps> = {}) {
  const props: ManagerProps = {
    roomId: 'room-1',
    topics: [],
    activeTopic: null,
    isHost: false,
    onTopicCreated: jest.fn(),
    onTopicSelected: jest.fn(),
    ...overrides,
  }
  const view = render(<TopicManager {...props} />)
  return { ...view, props }
}

beforeEach(() => {
  mockedCreateTopic.mockReset().mockResolvedValue({ data: null, error: null } as any)
  mockedDeleteTopic.mockReset().mockResolvedValue({ data: null, error: null } as any)
})

describe('TopicManager', () => {
  describe('creation form', () => {
    it('TC-PLAN088: shows the create form only for hosts', () => {
      const hostView = renderManager({ isHost: true })
      expect(screen.getByPlaceholderText(/Story title/)).toBeInTheDocument()
      hostView.unmount()

      renderManager({ isHost: false })
      expect(screen.queryByPlaceholderText(/Story title/)).not.toBeInTheDocument()
    })

    it('TC-PLAN089: disables the submit button while the title is empty', () => {
      renderManager({ isHost: true })

      expect(screen.getByRole('button', { name: /Add Topic/ })).toBeDisabled()
    })

    it('TC-PLAN090: creates a topic without a timer and resets the form', async () => {
      const user = userEvent.setup()
      const { props } = renderManager({ isHost: true })

      await user.type(screen.getByPlaceholderText(/Story title/), 'User Login')
      await user.type(screen.getByPlaceholderText('Description (optional)'), 'OAuth + email')
      await user.click(screen.getByRole('button', { name: /Add Topic/ }))

      expect(mockedCreateTopic).toHaveBeenCalledWith({
        room_id: 'room-1',
        title: 'User Login',
        description: 'OAuth + email',
        is_active: false,
        timer_enabled: false,
        timer_seconds: null,
      })
      expect(props.onTopicCreated).toHaveBeenCalledTimes(1)
      await screen.findByRole('button', { name: /Add Topic/ })
      expect(screen.getByPlaceholderText(/Story title/)).toHaveValue('')
    })

    it('TC-PLAN091: creates a topic with a countdown when the timer is enabled', async () => {
      const user = userEvent.setup()
      renderManager({ isHost: true })

      await user.type(screen.getByPlaceholderText(/Story title/), 'Spike')
      await user.click(screen.getByText('Enable countdown timer'))
      const secondsInput = screen.getByPlaceholderText('60')
      await user.clear(secondsInput)
      await user.type(secondsInput, '90')
      await user.click(screen.getByRole('button', { name: /Add Topic/ }))

      expect(mockedCreateTopic).toHaveBeenCalledWith(
        expect.objectContaining({ timer_enabled: true, timer_seconds: 90 }),
      )
    })

    it('TC-PLAN092: rejects a timer value that is not greater than zero', () => {
      const alert = stubAlert()
      renderManager({ isHost: true })

      // Submit programmatically: the input has min={1}, so the browser's
      // native constraint validation would silently block a UI click submit
      // with 0 — this guard is the app-side safety net for programmatic submits.
      fireEvent.change(screen.getByPlaceholderText(/Story title/), { target: { value: 'Spike' } })
      fireEvent.click(screen.getByText('Enable countdown timer'))
      fireEvent.change(screen.getByPlaceholderText('60'), { target: { value: '0' } })
      fireEvent.submit(screen.getByRole('button', { name: /Add Topic/ }).closest('form')!)

      expect(alert).toHaveBeenCalledWith('Please enter a timer value in seconds greater than 0.')
      expect(mockedCreateTopic).not.toHaveBeenCalled()
      alert.mockRestore()
    })

    it('TC-PLAN093: blocks invalid timer values through native form validation', async () => {
      const user = userEvent.setup()
      renderManager({ isHost: true })

      await user.type(screen.getByPlaceholderText(/Story title/), 'Spike')
      await user.click(screen.getByText('Enable countdown timer'))
      const secondsInput = screen.getByPlaceholderText('60')
      await user.clear(secondsInput)
      await user.type(secondsInput, '0')
      await user.click(screen.getByRole('button', { name: /Add Topic/ }))

      expect(mockedCreateTopic).not.toHaveBeenCalled()
      expect(secondsInput).toBeInvalid()
    })
  })

  describe('deletion', () => {
    it('TC-PLAN094: deletes a topic after confirmation and refreshes the list', async () => {
      const confirm = stubConfirm(true)
      const user = userEvent.setup()
      const { props } = renderManager({
        isHost: true,
        topics: [aTopic()],
      })

      await user.click(screen.getByTitle('Delete topic'))

      expect(mockedDeleteTopic).toHaveBeenCalledWith('topic-1')
      expect(props.onTopicCreated).toHaveBeenCalledTimes(1)
      confirm.mockRestore()
    })

    it('TC-PLAN095: keeps the topic when the confirmation is dismissed', async () => {
      const confirm = stubConfirm(false)
      const user = userEvent.setup()
      renderManager({ isHost: true, topics: [aTopic()] })

      await user.click(screen.getByTitle('Delete topic'))

      expect(mockedDeleteTopic).not.toHaveBeenCalled()
      confirm.mockRestore()
    })

    it('TC-PLAN096: alerts when the delete fails', async () => {
      const alert = stubAlert()
      mockedDeleteTopic.mockResolvedValue({ data: null, error: { message: 'boom' } } as any)
      stubConfirm(true)
      const user = userEvent.setup()
      renderManager({ isHost: true, topics: [aTopic()] })

      await user.click(screen.getByTitle('Delete topic'))

      await screen.findByText('User Login') // ensure state settled
      expect(alert).toHaveBeenCalledWith('Failed to delete topic. Please try again.')
      alert.mockRestore()
    })

    it('TC-PLAN097: never renders delete buttons for non-hosts', () => {
      renderManager({ isHost: false, topics: [aTopic()] })

      expect(screen.queryByTitle('Delete topic')).not.toBeInTheDocument()
    })
  })

  describe('topic selection', () => {
    it('TC-PLAN098: lets hosts select a topic by clicking its row', () => {
      const { props } = renderManager({
        isHost: true,
        topics: [aTopic({ id: 'topic-1' }), aTopic({ id: 'topic-2', title: 'Other Story' })],
      })

      fireEvent.click(screen.getByText('Other Story'))

      expect(props.onTopicSelected).toHaveBeenCalledWith('topic-2')
    })

    it('TC-PLAN099: ignores row clicks from non-hosts', () => {
      const { props } = renderManager({
        isHost: false,
        topics: [aTopic()],
      })

      fireEvent.click(screen.getByText('User Login'))

      expect(props.onTopicSelected).not.toHaveBeenCalled()
    })
  })

  describe('topic badges', () => {
    it('TC-PLAN100: marks the active topic and shows its score when revealed', () => {
      renderManager({
        isHost: true,
        topics: [anActiveTopic({ is_revealed: true, average_score: 5 })],
        activeTopic: anActiveTopic({ is_revealed: true, average_score: 5 }),
      })

      expect(screen.getByText('Active')).toBeInTheDocument()
      expect(screen.getByText('5')).toBeInTheDocument()
      expect(screen.getByText('✓ Done')).toBeInTheDocument()
    })

    it('TC-PLAN101: marks an active overtime topic', () => {
      renderManager({
        isHost: true,
        topics: [anActiveTopic({ is_overtime: true })],
        activeTopic: anActiveTopic({ is_overtime: true }),
      })

      expect(screen.getByText('Overtime')).toBeInTheDocument()
    })

    it('TC-PLAN102: shows different empty-state copy for hosts and participants', () => {
      renderManager({ isHost: true })
      expect(screen.getByText('Create your first topic to start voting')).toBeInTheDocument()

      renderManager({ isHost: false })
      expect(screen.getByText('Waiting for host to add topics...')).toBeInTheDocument()
    })
  })

  describe('countdown timer', () => {
    let dateSpy: jest.SpyInstance
    let currentMs: number

    beforeEach(() => {
      jest.useFakeTimers()
      currentMs = 1_700_000_000_000
      dateSpy = jest.spyOn(Date, 'now').mockImplementation(() => currentMs)
    })

    afterEach(() => {
      dateSpy.mockRestore()
      jest.useRealTimers()
    })

    it('TC-PLAN103: counts down while an active timed topic is running', () => {
      renderManager({
        isHost: true,
        topics: [
          anActiveTopic({
            timer_enabled: true,
            timer_seconds: 60,
            discussion_started_at: new Date(currentMs - 10_000).toISOString(),
          }),
        ],
        activeTopic: anActiveTopic({
          timer_enabled: true,
          timer_seconds: 60,
          discussion_started_at: new Date(currentMs - 10_000).toISOString(),
        }),
      })

      expect(screen.getByText(/0m 50s/)).toBeInTheDocument()

      currentMs += 1_000
      act(() => {
        jest.advanceTimersByTime(1_000)
      })

      expect(screen.getByText(/0m 49s/)).toBeInTheDocument()
    })

    it('TC-PLAN104: does not count down when the topic has no timer', () => {
      renderManager({
        isHost: true,
        topics: [anActiveTopic()],
        activeTopic: anActiveTopic(),
      })

      expect(screen.queryByText(/0m \d\ds/)).not.toBeInTheDocument()
    })
  })
})
