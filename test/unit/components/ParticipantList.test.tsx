import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ParticipantList from '@/components/ParticipantList'
import { updateParticipantName } from '@/services/participants.service'
import { aHost, aParticipant } from '../../helpers/factories'
import { setLocation, stubAlert } from '../../helpers/stubs'

jest.mock('@/services/participants.service')

const mockedUpdateParticipantName = jest.mocked(updateParticipantName)

type ListProps = {
  participants: ReturnType<typeof aParticipant>[]
  votedParticipantIds: Set<string>
  currentUserId?: string
  onParticipantUpdated?: jest.Mock
}

function renderList(overrides: Partial<ListProps> = {}) {
  const props: ListProps = {
    participants: [],
    votedParticipantIds: new Set<string>(),
    currentUserId: undefined,
    onParticipantUpdated: jest.fn(),
    ...overrides,
  }
  const view = render(<ParticipantList {...props} />)
  return { ...view, props }
}

beforeEach(() => {
  mockedUpdateParticipantName.mockReset()
  mockedUpdateParticipantName.mockResolvedValue({ data: null, error: null } as any)
  setLocation('/room/ABC123')
})

describe('ParticipantList', () => {
  it('TC-PLAN071: renders the participant count and names', () => {
    renderList({
      participants: [aParticipant(), aParticipant({ id: 'participant-2', display_name: 'Sam' })],
    })

    expect(screen.getByText('Participants (2)')).toBeInTheDocument()
    expect(screen.getByText('Alex')).toBeInTheDocument()
    expect(screen.getByText('Sam')).toBeInTheDocument()
  })

  it('TC-PLAN072: renders the avatar as the upper-cased first letter', () => {
    renderList({ participants: [aParticipant({ display_name: 'alex' })] })

    expect(screen.getByText('A')).toBeInTheDocument()
  })

  it('TC-PLAN073: marks hosts with a crown', () => {
    renderList({ participants: [aHost()] })

    expect(screen.getByText('👑 Host')).toBeInTheDocument()
  })

  it('TC-PLAN074: marks the current user with "(You)" and gives them an edit button', () => {
    renderList({
      participants: [aParticipant(), aParticipant({ id: 'participant-2', display_name: 'Sam' })],
      currentUserId: 'participant-1',
    })

    expect(screen.getByText('(You)')).toBeInTheDocument()
    expect(screen.getByTitle('Edit name')).toBeInTheDocument()
    expect(screen.getAllByTitle('Edit name')).toHaveLength(1)
  })

  it('TC-PLAN075: shows who has voted and who is still waiting', () => {
    renderList({
      participants: [aParticipant(), aParticipant({ id: 'participant-2', display_name: 'Sam' })],
      votedParticipantIds: new Set(['participant-1']),
    })

    expect(screen.getByText('Voted')).toBeInTheDocument()
    expect(screen.getByText('Waiting...')).toBeInTheDocument()
  })

  it('TC-PLAN076: saves a renamed participant and updates localStorage for the current user', async () => {
    const user = userEvent.setup()
    renderList({
      participants: [aParticipant()],
      currentUserId: 'participant-1',
    })

    await user.click(screen.getByTitle('Edit name'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, 'Alexandra')
    await user.click(screen.getByTitle('Save'))

    await waitFor(() => {
      expect(mockedUpdateParticipantName).toHaveBeenCalledWith('participant-1', 'Alexandra')
    })
    expect(localStorage.getItem('participant_ABC123')).toBe('participant-1')
    await waitFor(() => {
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })
  })

  it('TC-PLAN077: rejects names shorter than 2 characters', async () => {
    const alert = stubAlert()
    const user = userEvent.setup()
    renderList({
      participants: [aParticipant()],
      currentUserId: 'participant-1',
    })

    await user.click(screen.getByTitle('Edit name'))
    const input = screen.getByRole('textbox')
    await user.clear(input)
    await user.type(input, 'A')
    await user.click(screen.getByTitle('Save'))

    expect(alert).toHaveBeenCalledWith('Name must be at least 2 characters long')
    expect(mockedUpdateParticipantName).not.toHaveBeenCalled()
    alert.mockRestore()
  })

  it('TC-PLAN078: alerts when the rename fails', async () => {
    const alert = stubAlert()
    mockedUpdateParticipantName.mockResolvedValue({
      data: null,
      error: { message: 'update failed' },
    } as any)
    const user = userEvent.setup()
    renderList({
      participants: [aParticipant()],
      currentUserId: 'participant-1',
    })

    await user.click(screen.getByTitle('Edit name'))
    await user.click(screen.getByTitle('Save'))

    await waitFor(() => {
      expect(alert).toHaveBeenCalledWith('Failed to update name. Please try again.')
    })
    alert.mockRestore()
  })

  it('TC-PLAN079: cancels editing without saving', async () => {
    const user = userEvent.setup()
    renderList({
      participants: [aParticipant()],
      currentUserId: 'participant-1',
    })

    await user.click(screen.getByTitle('Edit name'))
    await user.click(screen.getByTitle('Cancel'))

    expect(mockedUpdateParticipantName).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText('Alex')).toBeInTheDocument()
  })

  it('TC-PLAN080: does not offer an edit button for other participants', () => {
    renderList({
      participants: [aParticipant({ id: 'participant-2', display_name: 'Sam' })],
      currentUserId: 'participant-1',
    })

    expect(screen.queryByTitle('Edit name')).not.toBeInTheDocument()
  })
})
