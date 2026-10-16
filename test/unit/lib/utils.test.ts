import {
  calculateAverage,
  copyToClipboard,
  formatDate,
  formatAverageResult,
  formatDuration,
  formatRelativeTime,
  generateInviteCode,
  getProgressBarColor,
  getVoteCardColor,
} from '@/lib/utils'
import { stubClipboard } from '../../helpers/stubs'

describe('generateInviteCode', () => {
  const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZ'

  it('TC-PLAN002: generates a code of the default length (8)', () => {
    expect(generateInviteCode()).toHaveLength(8)
  })

  it('TC-PLAN003: generates a code of a custom length', () => {
    expect(generateInviteCode(4)).toHaveLength(4)
    expect(generateInviteCode(12)).toHaveLength(12)
  })

  it('TC-PLAN004: only uses the unambiguous alphabet (no 0, O, I, l)', () => {
    for (let i = 0; i < 100; i++) {
      for (const char of generateInviteCode()) {
        expect(ALPHABET).toContain(char)
      }
    }
  })

  it('TC-PLAN005: produces different codes across calls', () => {
    const codes = new Set(Array.from({ length: 50 }, () => generateInviteCode()))
    expect(codes.size).toBeGreaterThan(1)
  })
})

describe('calculateAverage', () => {
  it('TC-PLAN006: returns null when there are no votes', () => {
    expect(calculateAverage([])).toBeNull()
  })

  it('TC-PLAN007: returns null when only special cards were voted', () => {
    expect(calculateAverage(['?', '☕'])).toBeNull()
  })

  it('TC-PLAN008: ignores special cards mixed into numeric votes', () => {
    expect(calculateAverage(['☕', '5', '5'])).toBe(5)
    expect(calculateAverage(['?', '8'])).toBe(8)
  })

  it('TC-PLAN009: returns the single vote as the mode', () => {
    expect(calculateAverage(['5'])).toBe(5)
  })

  it('TC-PLAN010: returns the most frequent vote', () => {
    expect(calculateAverage(['5', '5', '8'])).toBe(5)
    expect(calculateAverage(['1', '2', '2', '3'])).toBe(2)
  })

  it('TC-PLAN011: treats "1/2" as 0.5', () => {
    expect(calculateAverage(['1/2', '1/2', '1'])).toBe(0.5)
  })

  it('TC-PLAN012: handles a tie by parsing the sorted joined string (documents current behaviour)', () => {
    // Ties are joined with " or " and parseFloat'd — so the smallest value wins
    expect(calculateAverage(['3.5', '5'])).toBe(3.5)
    expect(calculateAverage(['21', '40'])).toBe(21)
  })

  it('TC-PLAN013: returns 0 when all votes are 0', () => {
    expect(calculateAverage(['0', '0'])).toBe(0)
  })
})

describe('formatAverageResult', () => {
  it('TC-PLAN014: returns null when there are no numeric votes', () => {
    expect(formatAverageResult([])).toBeNull()
    expect(formatAverageResult(['?', '☕'])).toBeNull()
  })

  it('TC-PLAN015: returns the winning value as-is', () => {
    expect(formatAverageResult(['5', '5', '8'])).toBe('5')
  })

  it('TC-PLAN016: keeps fractional values as their original string', () => {
    expect(formatAverageResult(['1/2', '1/2'])).toBe('1/2')
  })

  it('TC-PLAN017: joins tied values with " or ", sorted numerically', () => {
    expect(formatAverageResult(['5', '3.5'])).toBe('3.5 or 5')
    expect(formatAverageResult(['40', '21'])).toBe('21 or 40')
  })
})

describe('formatDate', () => {
  it('TC-PLAN018: formats a timestamp as a readable date', () => {
    // Built from local date parts so the expectation is timezone-independent
    const timestamp = new Date(2024, 0, 15, 15, 45).toISOString()
    const formatted = formatDate(timestamp)

    expect(formatted).toMatch(/Jan 15, 2024/)
    expect(formatted).toMatch(/3:45 PM/)
  })
})

describe('formatDuration', () => {
  it('TC-PLAN019: returns an em dash for missing or invalid values', () => {
    expect(formatDuration(null)).toBe('—')
    expect(formatDuration(undefined)).toBe('—')
    expect(formatDuration(Number.NaN)).toBe('—')
  })

  it('TC-PLAN020: formats seconds below a minute', () => {
    expect(formatDuration(0)).toBe('0m 00s')
    expect(formatDuration(59)).toBe('0m 59s')
  })

  it('TC-PLAN021: formats minutes with padded seconds', () => {
    expect(formatDuration(60)).toBe('1m 00s')
    expect(formatDuration(252)).toBe('4m 12s')
  })

  it('TC-PLAN022: formats hours with padded minutes and drops seconds', () => {
    expect(formatDuration(3600)).toBe('1h 00m')
    expect(formatDuration(3661)).toBe('1h 01m')
    expect(formatDuration(7200)).toBe('2h 00m')
  })

  it('TC-PLAN023: clamps negative values to zero', () => {
    expect(formatDuration(-5)).toBe('0m 00s')
  })

  it('TC-PLAN024: rounds fractional seconds', () => {
    expect(formatDuration(90.6)).toBe('1m 31s')
  })
})

describe('formatRelativeTime', () => {
  beforeEach(() => {
    jest.useFakeTimers()
    jest.setSystemTime(new Date('2024-01-15T12:00:00Z'))
  })

  afterEach(() => {
    jest.useRealTimers()
  })

  it('TC-PLAN025: returns "just now" for less than a minute', () => {
    expect(formatRelativeTime('2024-01-15T12:00:00Z')).toBe('just now')
    expect(formatRelativeTime('2024-01-15T11:59:30Z')).toBe('just now')
  })

  it('TC-PLAN026: returns minutes ago', () => {
    expect(formatRelativeTime('2024-01-15T11:55:00Z')).toBe('5 minutes ago')
  })

  it('TC-PLAN027: returns hours ago', () => {
    expect(formatRelativeTime('2024-01-15T10:00:00Z')).toBe('2 hours ago')
  })

  it('TC-PLAN028: returns days ago', () => {
    expect(formatRelativeTime('2024-01-12T12:00:00Z')).toBe('3 days ago')
  })
})

describe('copyToClipboard', () => {
  it('TC-PLAN029: resolves to true and writes to the clipboard on success', async () => {
    const { writeText } = stubClipboard()

    const result = await copyToClipboard('hello')

    expect(result).toBe(true)
    expect(writeText).toHaveBeenCalledWith('hello')
  })

  it('TC-PLAN030: resolves to false when the clipboard write fails', async () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {})
    stubClipboard().writeText.mockRejectedValueOnce(new Error('denied'))

    const result = await copyToClipboard('hello')

    expect(result).toBe(false)
    expect(consoleSpy).toHaveBeenCalled()
    consoleSpy.mockRestore()
  })
})

describe('getVoteCardColor', () => {
  it.each([
    ['0', 'bg-green-500'],
    ['1/2', 'bg-blue-500'],
    ['1', 'bg-blue-500'],
    ['2', 'bg-blue-500'],
    ['3.5', 'bg-cyan-500'],
    ['5', 'bg-cyan-500'],
    ['7', 'bg-yellow-500'],
    ['10.5', 'bg-yellow-500'],
    ['14', 'bg-orange-500'],
    ['21', 'bg-orange-500'],
    ['40', 'bg-red-500'],
    ['?', 'bg-gray-500'],
    ['☕', 'bg-amber-600'],
  ])('TC-PLAN001: maps vote card value %s to its color class %s', (value, expectedColor) => {
    expect(getVoteCardColor(value)).toBe(expectedColor)
  })
})

describe('getProgressBarColor', () => {
  it('TC-PLAN031: always uses the primary bar color', () => {
    expect(getProgressBarColor('5')).toBe('bg-primary-600')
    expect(getProgressBarColor('?')).toBe('bg-primary-600')
  })
})
