import { test, expect } from './fixtures/test'

test.describe('Room', () => {
  test('TC-PLAN173: shows the not-found state for an unknown code and navigates home', async ({ roomPage }) => {
    await roomPage.open('ZZZZ99')

    await expect(roomPage.notFoundHeading).toBeVisible()

    await roomPage.goHomeButton.click()
    await expect(roomPage.page).toHaveURL(/\/$/)
  })

  test('TC-PLAN174: first joiner becomes the host with full controls', async ({ homePage, roomPage }) => {
    await homePage.goto()
    await homePage.createRoom()
    await expect(roomPage.joinHeading).toBeVisible()

    await roomPage.joinAs('Alex')

    await expect(roomPage.hostBadge).toBeVisible()
    await expect(roomPage.youMarker).toBeVisible()
    await expect(roomPage.noTopicHostPrompt).toBeVisible()
    await expect(roomPage.noActiveTopicPrompt).toBeVisible()
  })

  test('TC-PLAN175: keeps a participant signed in across reloads', async ({ homePage, roomPage }) => {
    await homePage.goto()
    await homePage.createRoom()
    await roomPage.joinAs('Alex')
    await expect(roomPage.hostBadge).toBeVisible()

    await roomPage.reload()

    await expect(roomPage.youMarker).toBeVisible()
    await expect(roomPage.joinHeading).toBeHidden()
  })

  test('TC-PLAN176: rejects a display name that is already taken', async ({ roomPage, mockDB }) => {
    const room = mockDB.seedRoom('ABC123')
    mockDB.seedParticipant(room.id as string, 'Alex', true)

    await roomPage.open('ABC123')
    await roomPage.joinAs('Alex')

    await expect(roomPage.nameTakenError).toBeVisible()
  })

  test('TC-PLAN177: observers can watch but cannot vote', async ({ roomPage, mockDB }) => {
    const room = mockDB.seedRoom('ABC123')
    mockDB.seedParticipant(room.id as string, 'Alex', true)
    mockDB.seedTopic(room.id as string, 'User Login', { is_active: true })

    await roomPage.open('ABC123')
    await roomPage.joinAsObserver('Watcher')

    await expect(roomPage.observerModeHeading).toBeVisible()
    await expect(roomPage.observerNotice).toBeVisible()
    await expect(roomPage.observerBadge).toBeVisible()
    await expect(roomPage.voteCard('5')).toBeHidden()
  })

  test('TC-PLAN178: shows how many people are already in the room', async ({ roomPage, mockDB }) => {
    const room = mockDB.seedRoom('ABC123')
    mockDB.seedParticipant(room.id as string, 'Alex', true)
    mockDB.seedParticipant(room.id as string, 'Sam')

    await roomPage.open('ABC123')

    await expect(roomPage.page.getByText('2 people already in room')).toBeVisible()
  })
})
