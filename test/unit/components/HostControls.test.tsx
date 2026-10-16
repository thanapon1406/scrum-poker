import { fireEvent, render, screen } from '@testing-library/react'
import HostControls from '@/components/HostControls'

type ControlsProps = {
  hasActiveTopic: boolean
  isRevealed: boolean
  hasVotes: boolean
  onReveal: jest.Mock
  onReset: jest.Mock
}

function renderControls(overrides: Partial<Omit<ControlsProps, 'onReveal' | 'onReset'>> = {}) {
  const props: ControlsProps = {
    hasActiveTopic: true,
    isRevealed: false,
    hasVotes: true,
    onReveal: jest.fn(),
    onReset: jest.fn(),
    ...overrides,
  }
  const view = render(<HostControls {...props} />)
  return { ...view, props }
}

describe('HostControls', () => {
  it('TC-PLAN067: prompts to pick a topic when there is no active topic', () => {
    renderControls({ hasActiveTopic: false })

    expect(screen.getByText('Select or create a topic to start voting')).toBeInTheDocument()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('TC-PLAN068: offers enabled reveal and reset buttons when votes exist', () => {
    const { props } = renderControls()

    const reveal = screen.getByRole('button', { name: /Reveal Votes/ })
    const reset = screen.getByRole('button', { name: /Reset Votes/ })
    expect(reveal).toBeEnabled()
    expect(reset).toBeEnabled()

    fireEvent.click(reveal)
    expect(props.onReveal).toHaveBeenCalledTimes(1)

    fireEvent.click(reset)
    expect(props.onReset).toHaveBeenCalledTimes(1)
  })

  it('TC-PLAN069: disables reveal once votes are revealed', () => {
    renderControls({ isRevealed: true })

    const reveal = screen.getByRole('button', { name: /Votes Revealed/ })
    expect(reveal).toBeDisabled()
  })

  it('TC-PLAN070: disables both actions and explains why when nobody has voted', () => {
    renderControls({ hasVotes: false })

    expect(screen.getByRole('button', { name: /Reveal Votes/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Reset Votes/ })).toBeDisabled()
    expect(screen.getByText('Waiting for participants to vote...')).toBeInTheDocument()
  })
})
