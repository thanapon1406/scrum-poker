import { fireEvent, render, screen } from '@testing-library/react'
import VotingCard from '@/components/VotingCard'
import type { VoteValue } from '@/types'

type CardProps = {
  value: VoteValue
  isSelected: boolean
  isDisabled: boolean
  onClick: jest.Mock
}

function renderCard(overrides: Partial<Omit<CardProps, 'onClick'>> = {}) {
  const props: CardProps = {
    value: '5',
    isSelected: false,
    isDisabled: false,
    onClick: jest.fn(),
    ...overrides,
  }
  const view = render(<VotingCard {...props} />)
  return { ...view, props }
}

describe('VotingCard', () => {
  it('TC-PLAN059: renders the value and the estimate time for numeric cards', () => {
    renderCard({ value: '5' })

    const card = screen.getByRole('button')
    expect(card).toHaveTextContent('5')
    expect(card).toHaveTextContent('5h')
  })

  it('TC-PLAN060: renders the "1/2" card with its fractional estimate', () => {
    renderCard({ value: '1/2' })

    expect(screen.getByRole('button')).toHaveTextContent('0.5h')
  })

  it('TC-PLAN061: hides the estimate for the unknown card', () => {
    const { container } = renderCard({ value: '?' })

    expect(container.textContent).toBe('?')
  })

  it('TC-PLAN062: hides the estimate for the break card', () => {
    const { container } = renderCard({ value: '☕' })

    expect(container.textContent).toBe('☕')
  })

  it('TC-PLAN063: calls onClick when clicked', () => {
    const { props } = renderCard()

    fireEvent.click(screen.getByRole('button'))

    expect(props.onClick).toHaveBeenCalledTimes(1)
  })

  it('TC-PLAN064: is disabled when isDisabled is set', () => {
    renderCard({ isDisabled: true })

    expect(screen.getByRole('button')).toBeDisabled()
  })

  it('TC-PLAN065: shows the selection badge when selected', () => {
    const { container } = renderCard({ isSelected: true })

    expect(container.querySelector('.-top-2')).toBeInTheDocument()
  })

  it('TC-PLAN066: does not show the selection badge when unselected', () => {
    const { container } = renderCard({ isSelected: false })

    expect(container.querySelector('.-top-2')).not.toBeInTheDocument()
  })
})
