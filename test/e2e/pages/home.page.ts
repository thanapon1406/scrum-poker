import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Page Object for the home page (`/`).
 * Locators live as fields; every user flow is an async method so specs stay
 * free of selector details.
 */
export class HomePage {
  readonly page: Page
  readonly heading: Locator
  readonly createRoomButton: Locator
  readonly joinCodeInput: Locator
  readonly joinRoomButton: Locator
  readonly joinError: Locator

  constructor(page: Page) {
    this.page = page
    this.heading = page.getByRole('heading', { name: 'Planning Poker' })
    this.createRoomButton = page.getByRole('button', { name: /Create Room/ })
    this.joinCodeInput = page.getByPlaceholder('Enter invite code')
    this.joinRoomButton = page.getByRole('button', { name: /Join Room/ })
    this.joinError = page.getByText('Please enter an invite code')
  }

  async goto() {
    await this.page.goto('/')
  }

  async expectVisible() {
    await expect(this.heading).toBeVisible()
  }

  async createRoom() {
    await this.createRoomButton.click()
  }

  async joinWithCode(code: string) {
    await this.joinCodeInput.fill(code)
    await this.joinRoomButton.click()
  }
}
