/**
 * Feature suite — Room invite-code entry (create / join).
 *
 * This is the dedicated Verification & Validation (V&V) assignment suite for the
 * assignment section 2.3 "Unit Test Implementation". It exercises one feature
 * (getting a user into a room by invite code) at the page/unit level and shows
 * each required test-case category explicitly:
 *
 *   2.3.1 Happy path ............ TC-PLAN183
 *   2.3.2 Alternative / failure . TC-PLAN184
 *   2.3.3 Stub .................. TC-PLAN185  (canned code generator)
 *   2.3.4 Spy ................... TC-PLAN186  (observes the real console.error)
 *   2.3.5 Mock .................. TC-PLAN187  (mocked rooms.service + expectations)
 *   2.3.6 Faker ................. TC-PLAN188  (dynamic invite code)
 */
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { faker } from '@faker-js/faker'
import HomePage from '@/app/page'
import { createRoom } from '@/services/rooms.service'
import { generateInviteCode } from '@/lib/utils'
import { aRoom } from '../../helpers/factories'

const mockPush = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: jest.fn(),
    back: jest.fn(),
    prefetch: jest.fn(),
  }),
}))

// 2.3.5 Mock: replace the data-access collaborator with a jest mock.
jest.mock('@/services/rooms.service')

// 2.3.3 Stub: keep the real helpers, but replace the code generator with a
// deterministic stub so the redirect target can be asserted exactly.
jest.mock('@/lib/utils', () => ({
  ...jest.requireActual('@/lib/utils'),
  generateInviteCode: jest.fn(),
}))

const mockedCreateRoom = jest.mocked(createRoom)
const mockedGenerateInviteCode = jest.mocked(generateInviteCode)

const STUB_INVITE_CODE = 'STUBCODE'

beforeEach(() => {
  mockPush.mockClear()
  mockedCreateRoom.mockReset().mockResolvedValue({ data: aRoom(), error: null } as any)
  mockedGenerateInviteCode.mockReset().mockReturnValue(STUB_INVITE_CODE)
})

afterEach(() => {
  jest.restoreAllMocks()
})

describe('Room invite-code entry', () => {
  // ------------------------------------------------------------------
  // 2.3.1 Success (happy path)
  // ------------------------------------------------------------------
  it('TC-PLAN183: creates a room and redirects the host to the generated invite code', async () => {
    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledTimes(1)
    })

    // The redirect target must be the very code that was persisted.
    const persistedCode = mockedCreateRoom.mock.calls[0][0]
    expect(mockPush).toHaveBeenCalledWith(`/room/${persistedCode}`)
  })

  // ------------------------------------------------------------------
  // 2.3.2 Alternative / failure
  // ------------------------------------------------------------------
  it('TC-PLAN184: surfaces the error banner and stays put when room creation fails', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    mockedCreateRoom.mockResolvedValueOnce({
      data: null,
      error: { message: 'insert failed' },
    } as any)

    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    expect(
      await screen.findByText('Failed to create room. Please try again.'),
    ).toBeInTheDocument()
    expect(mockPush).not.toHaveBeenCalled()
    // The busy state is reset so the user can retry.
    expect(screen.getByRole('button', { name: /Create Room/ })).toBeEnabled()
  })

  // ------------------------------------------------------------------
  // 2.3.3 Stub
  // ------------------------------------------------------------------
  it('TC-PLAN185: uses the canned invite code returned by the stubbed generator', async () => {
    const stubCode = 'FIXED123'
    mockedGenerateInviteCode.mockReturnValue(stubCode)

    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    await waitFor(() => {
      expect(mockedCreateRoom).toHaveBeenCalledWith(stubCode, false)
    })
    expect(mockedGenerateInviteCode).toHaveBeenCalled()
    expect(mockPush).toHaveBeenCalledWith(`/room/${stubCode}`)
  })

  // ------------------------------------------------------------------
  // 2.3.4 Spy
  // ------------------------------------------------------------------
  it('TC-PLAN186: reports the failure through the real console.error collaborator', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    mockedCreateRoom.mockRejectedValueOnce(new Error('network down'))

    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        'Error creating room:',
        expect.any(Error),
      )
    })
  })

  // ------------------------------------------------------------------
  // 2.3.5 Mock
  // ------------------------------------------------------------------
  it('TC-PLAN187: calls the mocked rooms.service exactly once with the generated code', async () => {
    mockedGenerateInviteCode.mockReturnValue('MOCKCODE')

    const user = userEvent.setup()
    render(<HomePage />)

    await user.click(screen.getByRole('button', { name: /Create Room/ }))

    await waitFor(() => {
      expect(mockedCreateRoom).toHaveBeenCalledTimes(1)
    })
    expect(mockedCreateRoom).toHaveBeenCalledWith('MOCKCODE', false)
  })

  // ------------------------------------------------------------------
  // 2.3.6 Faker — dynamically generated test data
  // ------------------------------------------------------------------
  it('TC-PLAN188: joins a room using a randomly generated invite code', async () => {
    const randomCode = faker.string.alpha({ length: 8, casing: 'upper' })

    const user = userEvent.setup()
    render(<HomePage />)

    // The input normalizes to uppercase, so feed it lower case on purpose.
    await user.type(screen.getByPlaceholderText('Enter invite code'), randomCode.toLowerCase())
    await user.click(screen.getByRole('button', { name: /Join Room/ }))

    expect(mockPush).toHaveBeenCalledWith(`/room/${randomCode}`)
  })
})
