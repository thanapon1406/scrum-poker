import { test, expect } from './fixtures/test'

test.describe('Home page', () => {
  test('TC-PLAN168: shows the hero and both actions', async ({ homePage }) => {
    await homePage.goto()

    await homePage.expectVisible()
    await expect(homePage.createRoomButton).toBeVisible()
    await expect(homePage.joinCodeInput).toBeVisible()
  })

  test('TC-PLAN169: uppercases the invite code while typing', async ({ homePage }) => {
    await homePage.goto()

    await homePage.joinCodeInput.fill('abc123')

    await expect(homePage.joinCodeInput).toHaveValue('ABC123')
  })

  test('TC-PLAN170: refuses to join without a code', async ({ homePage }) => {
    await homePage.goto()

    await homePage.joinRoomButton.click()

    await expect(homePage.joinError).toBeVisible()
  })

  test('TC-PLAN171: navigates to the join screen for an existing room', async ({ homePage, roomPage, mockDB }) => {
    mockDB.seedRoom('ABC123')
    await homePage.goto()

    await homePage.joinWithCode('abc123')

    await expect(homePage.page).toHaveURL(/\/room\/ABC123$/)
    await expect(roomPage.joinHeading).toBeVisible()
  })

  test('TC-PLAN172: creates a room and redirects to its join screen', async ({ homePage, roomPage }) => {
    await homePage.goto()

    await homePage.createRoom()

    await expect(homePage.page).toHaveURL(/\/room\/[1-9A-HJ-NP-Z]{8}$/)
    await expect(roomPage.joinHeading).toBeVisible()
    await expect(roomPage.firstJoinPrompt).toBeVisible()
  })
})
