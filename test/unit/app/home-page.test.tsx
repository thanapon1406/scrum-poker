import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import HomePage from '@/app/page'
import { createRoom } from '@/services/rooms.service'
import { aRoom } from '../../helpers/factories'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn(), back: jest.fn(), prefetch: jest.fn() }),
}))

const mockPush = jest.fn()

jest.mock('@/services/rooms.service')

const mockedCreateRoom = jest.mocked(createRoom)

beforeEach(() => {
  mockPush.mockClear()
  mockedCreateRoom.mockReset()
  mockedCreateRoom.mockResolvedValue({ data: aRoom(), error: null } as any)
})

describe('HomePage', () => {
  it('TC-PLAN132: renders the hero and both actions', () => {
    render(<HomePage />)

    expect(screen.getByRole('heading', { name: 'Planning Poker' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Create Room/ })).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter invite code')).toBeInTheDocument()
  })

  it('TC-PLAN133: normalizes the invite code to uppercase while typing', async () => {
    const user = userEvent.setup()
    render(<HomePage />)

    const input = screen.getByPlaceholderText('Enter invite code')
    await user.type(input, 'abc123')

    expect(input).toHaveValue('ABC123')
  })

  it('TC-PLAN134: refuses to join without an invite code', async () => {
    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Join Room/ }))

    expect(screen.getByText('Please enter an invite code')).toBeInTheDocument()
    expect(mockPush).not.toHaveBeenCalled()
  })

  it('TC-PLAN135: navigates to the room with the upper-cased code', async () => {
    const user = userEvent.setup()
    render(<HomePage />)

    await user.type(screen.getByPlaceholderText('Enter invite code'), 'abc123')
    await user.click(screen.getByRole('button', { name: /Join Room/ }))

    expect(mockPush).toHaveBeenCalledWith('/room/ABC123')
  })

  it('TC-PLAN136: creates a room and redirects to it', async () => {
    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringMatching(/^\/room\/[1-9A-HJ-NP-Z]{8}$/),
      )
    })
    expect(mockedCreateRoom).toHaveBeenCalledTimes(1)
  })

  it('TC-PLAN136b: creates a gated room when the approval checkbox is ticked', async () => {
    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('checkbox', { name: 'Require host approval to join' }))
    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    await waitFor(() =>
      expect(mockedCreateRoom).toHaveBeenCalledWith(expect.any(String), true),
    )
  })

  it('TC-PLAN137: shows a busy state while the room is being created', async () => {
    let resolveCreate: (value: any) => void = () => {}
    mockedCreateRoom.mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve
      }) as any,
    )
    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    expect(screen.getByRole('button', { name: 'Creating...' })).toBeDisabled()
    resolveCreate({ data: aRoom(), error: null })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Create Room/ })).toBeInTheDocument()
    })
  })

  it('TC-PLAN138: shows an error when the room cannot be created', async () => {
    mockedCreateRoom.mockResolvedValue({ data: null, error: { message: 'insert failed' } } as any)
    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    expect(await screen.findByText('Failed to create room. Please try again.')).toBeInTheDocument()
    expect(mockPush).not.toHaveBeenCalled()
  })
})
