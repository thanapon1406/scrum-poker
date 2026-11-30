import { fireEvent, render, screen } from '@testing-library/react'
import AccessControlPanel from '@/components/AccessControlPanel'
import { aPendingParticipant } from '../../helpers/factories'

type PanelProps = {
  requireApproval: boolean
  pendingParticipants: ReturnType<typeof aPendingParticipant>[]
  isToggling?: boolean
  isUpdatingId?: string | null
  onToggleApproval: jest.Mock
  onApprove: jest.Mock
  onReject: jest.Mock
}

function renderPanel(overrides: Partial<Omit<PanelProps, 'onToggleApproval' | 'onApprove' | 'onReject'>> = {}) {
  const props: PanelProps = {
    requireApproval: true,
    pendingParticipants: [],
    isToggling: false,
    isUpdatingId: null,
    onToggleApproval: jest.fn(),
    onApprove: jest.fn(),
    onReject: jest.fn(),
    ...overrides,
  }
  const view = render(<AccessControlPanel {...props} />)
  return { ...view, props }
}

describe('AccessControlPanel', () => {
  it('TC-PLAN200: describes the open policy and hides the request list when approval is off', () => {
    renderPanel({ requireApproval: false })

    expect(screen.getByText('Anyone with the invite link can join immediately')).toBeInTheDocument()
    expect(screen.queryByText(/Join requests/)).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Require host approval to join' })).not.toBeChecked()
  })

  it('TC-PLAN201: reports the toggle value back to the page', () => {
    const { props } = renderPanel({ requireApproval: false })

    fireEvent.click(screen.getByRole('checkbox', { name: 'Require host approval to join' }))

    expect(props.onToggleApproval).toHaveBeenCalledWith(true)
  })

  it('TC-PLAN202: cannot be toggled while the room row is being saved', () => {
    renderPanel({ isToggling: true })

    expect(screen.getByRole('checkbox', { name: 'Require host approval to join' })).toBeDisabled()
  })

  it('TC-PLAN203: shows an empty request list when nobody is waiting', () => {
    renderPanel()

    expect(screen.getByText('Join requests (0)')).toBeInTheDocument()
    expect(screen.getByText('No one is waiting right now.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument()
  })

  it('TC-PLAN204: lists every waiting participant with approve and reject actions', () => {
    const wendy = aPendingParticipant({ id: 'p-9', display_name: 'Wendy' })
    const tom = aPendingParticipant({ id: 'p-10', display_name: 'Tom' })
    const { props } = renderPanel({ pendingParticipants: [wendy, tom] })

    expect(screen.getByText('Join requests (2)')).toBeInTheDocument()
    expect(screen.getByText('Wendy')).toBeInTheDocument()
    expect(screen.getByText('Tom')).toBeInTheDocument()
    expect(screen.getAllByText('Waiting for approval')).toHaveLength(2)

    fireEvent.click(screen.getAllByRole('button', { name: 'Approve' })[0])
    expect(props.onApprove).toHaveBeenCalledWith('p-9')

    fireEvent.click(screen.getAllByRole('button', { name: 'Reject' })[1])
    expect(props.onReject).toHaveBeenCalledWith('p-10')
  })

  it('TC-PLAN205: locks the buttons of the request currently being updated', () => {
    renderPanel({
      pendingParticipants: [aPendingParticipant({ id: 'p-9' })],
      isUpdatingId: 'p-9',
    })

    expect(screen.getByRole('button', { name: 'Approve' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Reject' })).toBeDisabled()
  })

  it('TC-PLAN206: badges the host with the number of pending requests', () => {
    renderPanel({ pendingParticipants: [aPendingParticipant(), aPendingParticipant({ id: 'p-11' })] })

    expect(screen.getByText('2')).toBeInTheDocument()
  })
})
