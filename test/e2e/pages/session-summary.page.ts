import { expect, type Locator, type Page } from '@playwright/test'

/**
 * Page Object for the Session Summary modal that opens on top of the room.
 * All locators are scoped to the modal so they never collide with the
 * topic list underneath it.
 */
export class SessionSummaryModal {
  readonly modal: Locator
  readonly heading: Locator
  readonly closeButton: Locator

  constructor(page: Page) {
    this.modal = page.locator('.fixed.inset-0')
    this.heading = this.modal.getByText(/Session Summary/)
    this.closeButton = this.modal.getByRole('button', { name: 'Close' })
  }

  async expectVisible() {
    await expect(this.heading).toBeVisible()
  }

  async expectTopic(title: string) {
    await expect(this.modal.getByText(title)).toBeVisible()
  }

  async expectParticipant(name: string) {
    await expect(this.modal.getByText(name)).toBeVisible()
  }

  async close() {
    await this.closeButton.click()
  }
}
