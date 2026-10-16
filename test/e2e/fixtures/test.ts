import { test as base, expect, type BrowserContext } from '@playwright/test'
import { SupabaseRestMock } from './supabase-rest-mock'
import { HomePage } from '../pages/home.page'
import { RoomPage } from '../pages/room.page'

export { expect }

/**
 * Intercepts all Supabase REST traffic in a browser context and serves it from
 * the given in-memory database. Realtime websockets are closed if the installed
 * Playwright version supports intercepting them — the app works fine without
 * realtime for these flows (state refreshes via reloads and own actions).
 */
export async function bindSupabaseMock(context: BrowserContext, db: SupabaseRestMock) {
  await context.route('**/rest/v1/**', (route) => db.handle(route))

  const interceptsWebSockets = context as BrowserContext & {
    routeWebSocket?: (url: RegExp, handler: () => void) => Promise<void>
  }
  if (typeof interceptsWebSockets.routeWebSocket === 'function') {
    await interceptsWebSockets.routeWebSocket(/\/realtime\/v1\/websocket/, () => {})
  }
}

export const test = base.extend<{
  mockDB: SupabaseRestMock
  homePage: HomePage
  roomPage: RoomPage
}>({
  mockDB: [
    async ({ context }, use) => {
      const db = new SupabaseRestMock()
      await bindSupabaseMock(context, db)
      await use(db)
    },
    { auto: true },
  ],
  homePage: async ({ page }, use) => {
    await use(new HomePage(page))
  },
  roomPage: async ({ page }, use) => {
    await use(new RoomPage(page))
  },
})
