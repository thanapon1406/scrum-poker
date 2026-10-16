import { test, expect } from './fixtures/test'
import { SupabaseRestMock } from './fixtures/supabase-rest-mock'
import { bindSupabaseMock } from './fixtures/test'
import { HomePage } from './pages/home.page'
import { RoomPage } from './pages/room.page'
import { SessionSummaryModal } from './pages/session-summary.page'

/** Creates a room from the home page and joins as its host. */
async function startAsHost(homePage: HomePage, roomPage: RoomPage) {
  await homePage.goto()
  await homePage.createRoom()
  await roomPage.joinAs('Alex')
  await expect(roomPage.hostBadge).toBeVisible()
}

test.describe('Planning session', () => {
  test('TC-PLAN179: host runs a full estimation cycle', async ({ homePage, roomPage }) => {
    await startAsHost(homePage, roomPage)

    // Create and activate a topic
    await roomPage.createTopic('User Login', 'OAuth + email login')
    await expect(roomPage.topicTitle('User Login')).toBeVisible()
    await roomPage.selectTopic('User Login')
    await expect(roomPage.activeBadge).toBeVisible()

    // Vote
    await roomPage.vote('5')
    await expect(roomPage.votedStatus).toBeVisible()

    // Reveal and inspect results
    await roomPage.revealVotes()
    await expect(roomPage.finalResult).toBeVisible()
    await expect(roomPage.page.getByText('1 vote (100%)')).toBeVisible()
    await expect(roomPage.votesRevealedLabel).toBeVisible()
    await expect(roomPage.doneBadge).toBeVisible()

    // Host notes survive an edit + save + refetch (topic already has a
    // description from creation, so the notes appear in edit mode)
    await roomPage.saveNotes('Straightforward CRUD')
    // The notes show up in the results panel and in the topic list preview
    await expect(roomPage.page.getByText('Straightforward CRUD').first()).toBeVisible()

    // Session summary includes the completed topic
    await roomPage.viewSummaryButton.click()
    const summary = new SessionSummaryModal(roomPage.page)
    await summary.expectVisible()
    await summary.expectTopic('User Login')
    await summary.expectParticipant('Alex')
    await summary.close()
    await expect(roomPage.viewSummaryButton).toBeVisible()

    // Reset back to voting
    await roomPage.resetVotes()
    await expect(roomPage.castYourVote).toBeVisible()
    await expect(roomPage.finalResult).toBeHidden()
  })

  test('TC-PLAN180: countdown flags overtime when the timer runs out', async ({ homePage, roomPage }) => {
    await startAsHost(homePage, roomPage)

    await roomPage.fillTopic('Spike: caching')
    await roomPage.enableTimer('1')
    await roomPage.submitTopic()
    await expect(roomPage.topicTitle('Spike: caching')).toBeVisible()

    await roomPage.selectTopic('Spike: caching')
    await expect(roomPage.countdownBadge).toBeVisible()
    await expect(roomPage.overtimeBadge).toBeVisible({ timeout: 15_000 })
  })

  test('TC-PLAN181: leaving returns to the home page', async ({ homePage, roomPage }) => {
    await startAsHost(homePage, roomPage)

    await roomPage.leave()

    await expect(roomPage.page).toHaveURL(/\/$/)
    await expect(homePage.createRoomButton).toBeVisible()
  })
})

test.describe('Planning session — two participants', () => {
  test('TC-PLAN182: guest vote is combined into the revealed result', async ({ browser }) => {
    // Two browser contexts share one in-memory database
    const db = new SupabaseRestMock()
    const contextHost = await browser.newContext()
    const contextGuest = await browser.newContext()
    await bindSupabaseMock(contextHost, db)
    await bindSupabaseMock(contextGuest, db)

    const host = new RoomPage(await contextHost.newPage())
    await host.page.goto('/')
    await host.page.getByRole('button', { name: /Create Room/ }).click()
    await host.joinAs('Alex')
    await expect(host.hostBadge).toBeVisible()
    const roomUrl = host.page.url()

    await host.createTopic('API design')
    await expect(host.topicTitle('API design')).toBeVisible()
    await host.selectTopic('API design')
    await expect(host.activeBadge).toBeVisible()

    const guest = new RoomPage(await contextGuest.newPage())
    await guest.open(new URL(roomUrl).pathname.split('/').pop()!)
    await guest.joinAs('Sam')
    // "(You)" marks the current user's row (name and badge share one <p>)
    await expect(guest.youMarker).toBeVisible()

    // Guest votes 7
    await guest.vote('7')
    await expect(guest.votedStatus).toBeVisible()

    // Realtime is disabled in the mock — host reloads to pick up the guest vote
    await host.reload()
    await expect(host.youMarker).toBeVisible()
    await expect(host.participantRow('Sam').getByText('Voted')).toBeVisible()

    // Host votes 5 and reveals — 5 vs 7 is a tie
    await host.vote('5')
    await host.revealVotes()

    await expect(host.finalResult).toBeVisible()
    await expect(host.page.getByText('5 or 7')).toBeVisible()
    // Sam appears in both the participant list and the individual votes
    await expect(host.page.getByText('Sam').first()).toBeVisible()

    await contextHost.close()
    await contextGuest.close()
  })
})
