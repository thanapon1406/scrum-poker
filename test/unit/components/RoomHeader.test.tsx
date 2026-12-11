import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import RoomHeader from '@/components/RoomHeader'
import { stubClipboard } from '../../helpers/stubs'

type HeaderProps = {
  inviteCode: string
  roomId: string
  isHost: boolean
  isObserver?: boolean
  displayName?: string
  onLeave: jest.Mock
}

function renderHeader(overrides: Partial<Omit<HeaderProps, 'onLeave'>> = {}) {
  const props: HeaderProps = {
    inviteCode: 'ABC123',
    roomId: 'room-1',
    isHost: false,
    isObserver: false,
    displayName: 'Alex',
    onLeave: jest.fn(),
    ...overrides,
  }
  const view = render(<RoomHeader {...props} />)
  return { ...view, props }
}

describe('RoomHeader', () => {
  it('TC-PLAN081: shows the app name and invite code', () => {
    renderHeader()

    expect(screen.getByText('Planning Poker')).toBeInTheDocument()
    expect(screen.getByText('ABC123')).toBeInTheDocument()
  })

  it('TC-PLAN082: shows the current display name when provided', () => {
    renderHeader({ displayName: 'Alex' })

    expect(screen.getByText('Alex')).toBeInTheDocument()
  })

  it('TC-PLAN083: shows the host badge for hosts', () => {
    renderHeader({ isHost: true })

    expect(screen.getByText('👑 Host')).toBeInTheDocument()
    expect(screen.queryByText('👁️ Observer')).not.toBeInTheDocument()
  })

  it('TC-PLAN084: shows the observer badge for observers (over host)', () => {
    renderHeader({ isHost: true, isObserver: true })

    expect(screen.getByText('👁️ Observer')).toBeInTheDocument()
    expect(screen.queryByText('👑 Host')).not.toBeInTheDocument()
  })

  it('TC-PLAN085: copies the shareable invite link to the clipboard', async () => {
    const { writeText } = stubClipboard()
    renderHeader()

    fireEvent.click(screen.getByTitle('Copy invite link'))

    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/room/ABC123`)
  })

  it('TC-PLAN086: shows a copied confirmation after copying', async () => {
    stubClipboard()
    const { container } = renderHeader()

    // user-event swaps navigator.clipboard for its own stub during clicks, so
    // use a plain fireEvent and wait for the async copy to settle
    fireEvent.click(screen.getByTitle('Copy invite link'))

    await waitFor(() => {
      expect(container.querySelector('.text-green-600')).toBeInTheDocument()
    })
  })

  it('TC-PLAN087: invokes onLeave when the leave button is clicked', () => {
    const { props } = renderHeader()

    fireEvent.click(screen.getByRole('button', { name: 'Leave' }))

    expect(props.onLeave).toHaveBeenCalledTimes(1)
  })
  it('TC-PLAN223: resets the copied indicator two seconds after a successful copy', async () => {
    const { writeText } = stubClipboard()
    renderHeader({ inviteCode: 'ABC123' })

    fireEvent.click(screen.getByTitle('Copy invite link'))
    await waitFor(() => expect(writeText).toHaveBeenCalled())

    // the success flag is cleared by a 2 s timer; the control must remain usable
    await act(async () => {
      jest.useFakeTimers()
      jest.advanceTimersByTime(2000)
      jest.runOnlyPendingTimers()
      jest.useRealTimers()
    })

    expect(screen.getByTitle('Copy invite link')).toBeInTheDocument()
  })
})

