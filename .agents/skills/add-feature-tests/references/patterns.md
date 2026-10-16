# Patterns & skeletons

Copy-paste starting points for the three kinds of additions. All imports use the
`@/` alias (mapped for Jest in `jest.config.js`).

## A. Unit test for a pure helper (`lib/`)

```ts
// test/unit/lib/pricing.test.ts
import { calculateEstimate } from '@/lib/pricing'

describe('calculateEstimate', () => {
  it('TC-PLANxxx: <behaviour>', () => {
    expect(calculateEstimate(['5', '5'])).toBe(5)
  })

  it('TC-PLANxxx: <boundary>', () => {
    expect(calculateEstimate([])).toBeNull()
  })
})
```

## B. Unit test for a service (`services/`)

```ts
// test/unit/services/pricing.service.test.ts
import { supabaseMock } from '@/lib/__mocks__/supabase'
import * as pricingService from '@/services/pricing.service'

jest.mock('@/lib/supabase')

beforeEach(() => {
  supabaseMock.reset()
})

describe('getEstimates', () => {
  it('TC-PLANxxx: filters by room id', async () => {
    const rows = [{ id: 'e1' }]
    supabaseMock.configure({ estimates: { data: rows, error: null } })

    const result = await pricingService.getEstimates('room-1')

    const builder = supabaseMock.builderFor('estimates')
    expect(builder.select).toHaveBeenCalledWith('*')
    expect(builder.eq).toHaveBeenCalledWith('room_id', 'room-1')
    expect(result.data).toEqual(rows)
  })
})
```

## C. Unit test for a component (`components/`)

```tsx
// test/unit/components/ScoreBoard.test.tsx
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ScoreBoard from '@/components/ScoreBoard'
import { getScores } from '@/services/pricing.service'
import { stubAlert } from '../../helpers/stubs'

jest.mock('@/services/pricing.service')
const mockedGetScores = jest.mocked(getScores)

function renderBoard(overrides: Partial<Parameters<typeof ScoreBoard>[0]> = {}) {
  const props = { roomId: 'room-1', ...overrides }
  return render(<ScoreBoard {...props} />)
}

beforeEach(() => {
  mockedGetScores.mockReset().mockResolvedValue({ data: [], error: null } as any)
})

describe('ScoreBoard', () => {
  it('TC-PLANxxx: renders scores', async () => {
    mockedGetScores.mockResolvedValue({ data: [{ id: '1', points: 5 }], error: null } as any)

    renderBoard()

    expect(await screen.findByText('5')).toBeInTheDocument()
  })
})
```

## D. Page Object extension (`test/e2e/pages/`)

```ts
// add to RoomPage (or a new page file following the same shape)
readonly newFeatureWidget: Locator

// in the constructor:
this.newFeatureWidget = page.getByRole('region', { name: 'New Feature' })

// actions as methods:
async useNewFeature(input: string) {
  await this.newFeatureWidget.getByPlaceholder('Value').fill(input)
  await this.newFeatureWidget.getByRole('button', { name: 'Apply' }).click()
}
```

## E. E2E spec using the fixtures

```ts
// test/e2e/new-feature.spec.ts
import { test, expect } from './fixtures/test'

test.describe('New feature', () => {
  test('TC-PLANxxx: <user journey>', async ({ homePage, roomPage, mockDB }) => {
    const room = mockDB.seedRoom('ABC123')
    mockDB.seedParticipant(room.id as string, 'Alex', true)

    await roomPage.open('ABC123')
    await roomPage.joinAs('Sam')

    await roomPage.useNewFeature('42')
    await expect(roomPage.page.getByText('42')).toBeVisible()
  })
})
```

## ID allocation quick reference

1. `node test/scripts/generate-test-cases.mjs` → note "next free ID".
2. Title every new `it`/`test` with `TC-PLAN###: <behaviour>`.
3. Re-run the generator — it rewrites `test/TEST-CASES.md` and warns about gaps/duplicates.
