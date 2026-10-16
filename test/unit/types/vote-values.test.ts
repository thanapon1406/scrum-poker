import { VOTE_VALUES } from '@/types'

describe('VOTE_VALUES', () => {
  it('TC-PLAN035: contains the full deck of story point cards', () => {
    expect(VOTE_VALUES).toEqual([
      '0',
      '1/2',
      '1',
      '2',
      '3.5',
      '5',
      '7',
      '10.5',
      '14',
      '17.5',
      '21',
      '40',
      '?',
      '☕',
    ])
  })

  it('TC-PLAN036: has no duplicate card values', () => {
    expect(new Set(VOTE_VALUES).size).toBe(VOTE_VALUES.length)
  })
})
