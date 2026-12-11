import { test, expect } from './fixtures/test'
import { SupabaseRestMock } from './fixtures/supabase-rest-mock'
import { bindSupabaseMock } from './fixtures/test'
import { RoomPage } from './pages/room.page'

/**
 * TC-PLAN228 covers the participant-approval journey end to end in two browser
 * contexts, which is the gap recorded as W-1 in the Test Plan: until now the
 * approval workflow was verified only with mocked services. Realtime is blocked
 * by the fixture, so the host refreshes to pull the pending request, exactly as
 * a user without an open socket would.
 */
test.describe('Host approval journey', () => {
  test('TC-PLAN228: an unapproved joiner receives no room content until the host approves', async ({
    browser,
  }) => {
    const db = new SupabaseRestMock()
    const hostContext = await browser.newContext()
    const guestContext = await browser.newContext()
    await bindSupabaseMock(hostContext, db)
    await bindSupabaseMock(guestContext, db)

    // --- host creates the room and turns approval mode on
    const host = new RoomPage(await hostContext.newPage())
    await host.page.goto('/')
    await host.page.getByRole('button', { name: /Create Room/ }).click()
    await host.joinAs('Alex')
    await expect(host.hostBadge).toBeVisible()
    const inviteCode = new URL(host.page.url()).pathname.split('/').pop()!

    await host.createTopic('API design')
    await expect(host.topicTitle('API design')).toBeVisible()
    await host.selectTopic('API design')
    await expect(host.activeBadge).toBeVisible()

    await host.page.getByLabel('Require host approval to join').click()
    await expect(host.page.getByText('No one is waiting right now.')).toBeVisible()

    // --- guest asks to join and is parked outside the session
    const guest = new RoomPage(await guestContext.newPage())
    await guest.open(inviteCode)
    // observer mode is not grantable in a gated room: there is no row to approve
    await expect(
      guest.page.getByTitle('Unavailable while Host approval is required'),
    ).toBeDisabled()
    await guest.requestToJoin('Sam')

    const waiting = guest.waitingHeading
    await expect(waiting).toBeVisible()
    // the topic list is never fetched for an unapproved participant
    await expect(guest.topicTitle('API design')).toHaveCount(0)
    await expect(guest.youMarker).toHaveCount(0)

    // --- host sees the request in the Room Access panel and approves it
    await host.reload()
    await expect(host.page.getByText('Sam').first()).toBeVisible()
    await host.page.getByRole('button', { name: 'Approve' }).click()

    // --- the waiting client resolves through its own-row subscription or the
    // 3-second fallback read, and can then take part normally
    await expect(waiting).toBeHidden({ timeout: 15_000 })
    // the fixture blocks realtime, so the newly approved client reloads to hydrate
    await guest.reload()
    await expect(guest.topicTitle('API design')).toBeVisible()
    await guest.vote('5')
    await expect(guest.votedStatus).toBeVisible()

    // --- the approved member now appears in the host roster
    await host.reload()
    await expect(host.participantRow('Sam')).toBeVisible()

    await hostContext.close()
    await guestContext.close()
  })

  test('TC-PLAN229: a rejected joiner is told so and can ask again', async ({ browser }) => {
    const db = new SupabaseRestMock()
    const hostContext = await browser.newContext()
    const guestContext = await browser.newContext()
    await bindSupabaseMock(hostContext, db)
    await bindSupabaseMock(guestContext, db)

    const host = new RoomPage(await hostContext.newPage())
    await host.page.goto('/')
    await host.page.getByRole('button', { name: /Create Room/ }).click()
    await host.joinAs('Alex')
    const inviteCode = new URL(host.page.url()).pathname.split('/').pop()!

    await host.page.getByLabel('Require host approval to join').click()

    const guest = new RoomPage(await guestContext.newPage())
    await guest.open(inviteCode)
    await guest.requestToJoin('Sam')
    await expect(guest.waitingHeading).toBeVisible()

    await host.reload()
    await host.page.getByRole('button', { name: 'Reject' }).click()

    // the declined client is told so, and is offered a way to ask again
    await expect(
      guest.page.getByRole('heading', { name: 'Request not approved' }),
    ).toBeVisible({ timeout: 15_000 })
    await guest.page.getByRole('button', { name: /Request to join again/ }).click()
    await expect(guest.waitingHeading).toBeVisible()

    await hostContext.close()
    await guestContext.close()
  })
})
