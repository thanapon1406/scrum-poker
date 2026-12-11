import { type Locator, type Page } from '@playwright/test'

/** Estimate-time suffix shown inside each voting card (drives the accessible name). */
const ESTIMATE_LABELS: Record<string, string> = {
  '0': '0h',
  '1/2': '0.5h',
  '1': '1h',
  '2': '2h',
  '3.5': '3.5h',
  '5': '5h',
  '7': '7h',
  '10.5': '10.5h',
  '14': '14h',
  '17.5': '17.5h',
  '21': '21h',
  '40': '40h',
  '?': '?',
  '☕': '☕',
}

/**
 * Page Object for `/room/[inviteCode]` — covers the join screen, the
 * not-found state and the main room (topics, voting, host controls).
 */
export class RoomPage {
  readonly page: Page

  // ---- Join screen ----
  readonly joinHeading: Locator
  readonly nameInput: Locator
  readonly joinAsParticipantButton: Locator
  readonly requestToJoinButton: Locator
  readonly waitingHeading: Locator
  readonly joinAsObserverButton: Locator
  readonly firstJoinPrompt: Locator
  readonly nameTakenError: Locator
  readonly joinFailedError: Locator

  // ---- Not-found state ----
  readonly notFoundHeading: Locator
  readonly goHomeButton: Locator

  // ---- Main room ----
  readonly hostBadge: Locator
  readonly observerBadge: Locator
  readonly youMarker: Locator
  readonly leaveButton: Locator
  readonly noTopicHostPrompt: Locator
  readonly noActiveTopicPrompt: Locator

  // ---- Topics ----
  readonly topicTitleInput: Locator
  readonly topicDescriptionInput: Locator
  readonly addTopicButton: Locator
  readonly timerToggle: Locator
  readonly timerSecondsInput: Locator
  readonly activeBadge: Locator
  readonly doneBadge: Locator

  // ---- Voting & host controls ----
  readonly castYourVote: Locator
  readonly votedStatus: Locator
  readonly observerModeHeading: Locator
  readonly observerNotice: Locator
  readonly revealButton: Locator
  readonly resetButton: Locator
  readonly votesRevealedLabel: Locator
  readonly finalResult: Locator

  // ---- Timer ----
  readonly countdownBadge: Locator
  readonly overtimeBadge: Locator

  // ---- Host notes ----
  readonly editNotesButton: Locator
  readonly notesInput: Locator
  readonly saveNotesButton: Locator

  // ---- Session summary ----
  readonly viewSummaryButton: Locator

  constructor(page: Page) {
    this.page = page

    this.joinHeading = page.getByText('Join Planning Poker')
    this.nameInput = page.getByPlaceholder('e.g., John Doe')
    this.joinAsParticipantButton = page.getByRole('button', { name: /Join as Participant/ })
    this.requestToJoinButton = page.getByRole('button', { name: /Request to Join/ })
    this.waitingHeading = page.getByRole('heading', { name: 'Waiting for approval' })
    this.joinAsObserverButton = page.getByRole('button', { name: /Join as Observer/ })
    this.firstJoinPrompt = page.getByText('Be the first to join!')
    this.nameTakenError = page.getByText('This name is already taken. Please choose another.')
    this.joinFailedError = page.getByText('Failed to join room. Please try again.')

    this.notFoundHeading = page.getByRole('heading', { name: 'Room Not Found' })
    this.goHomeButton = page.getByRole('button', { name: 'Go Home' })

    // The host badge renders in both the header and the participant list
    this.hostBadge = page.getByText('👑 Host').first()
    this.observerBadge = page.getByText('👁️ Observer')
    this.youMarker = page.getByText('(You)')
    this.leaveButton = page.getByRole('button', { name: 'Leave' })
    this.noTopicHostPrompt = page.getByText('Create a topic to start estimating')
    this.noActiveTopicPrompt = page.getByText('Select or create a topic to start voting')

    this.topicTitleInput = page.getByPlaceholder(/Story title/)
    this.topicDescriptionInput = page.getByPlaceholder('Description (optional)')
    this.addTopicButton = page.getByRole('button', { name: /Add Topic/ })
    this.timerToggle = page.getByText('Enable countdown timer')
    this.timerSecondsInput = page.getByPlaceholder('60')
    this.activeBadge = page.getByText('Active')
    this.doneBadge = page.getByText('✓ Done')

    this.castYourVote = page.getByText('Cast Your Vote')
    this.votedStatus = page.getByText('Voted')
    this.observerModeHeading = page.getByText('Waiting for Votes (Observer Mode)')
    this.observerNotice = page.getByText('You can watch the voting but cannot participate')
    this.revealButton = page.getByRole('button', { name: /Reveal Votes/ })
    this.resetButton = page.getByRole('button', { name: /Reset Votes/ })
    this.votesRevealedLabel = page.getByText('✓ Votes Revealed')
    this.finalResult = page.getByText('Final Result')

    this.countdownBadge = page.getByText(/Countdown:/)
    this.overtimeBadge = page.getByText(/Overtime:/)

    this.editNotesButton = page.getByTitle('Edit notes')
    this.notesInput = page.getByPlaceholder('Add notes about this estimation...')
    this.saveNotesButton = page.getByRole('button', { name: /Save Notes/ })

    this.viewSummaryButton = page.getByRole('button', { name: /View Session Summary/ })
  }

  /** Voting card for a card value, e.g. voteCard('5') → button named "5 5h". */
  voteCard(value: string): Locator {
    return this.page.getByRole('button', { name: `${value} ${ESTIMATE_LABELS[value] ?? value}` })
  }

  /** First topic-row heading matching the given title. */
  topicTitle(title: string): Locator {
    return this.page.getByText(title).first()
  }

  /** Participant row in the list for a display name. */
  participantRow(name: string): Locator {
    return this.page.locator('div.p-3', { hasText: name })
  }

  async open(inviteCode: string) {
    await this.page.goto(`/room/${inviteCode}`)
  }

  async reload() {
    await this.page.reload()
  }

  async joinAs(displayName: string) {
    await this.nameInput.fill(displayName)
    await this.joinAsParticipantButton.click()
  }

  /** Submits a join request in a room that requires host approval. */
  async requestToJoin(displayName: string) {
    await this.nameInput.fill(displayName)
    await this.requestToJoinButton.click()
  }

  async joinAsObserver(displayName: string) {
    await this.nameInput.fill(displayName)
    await this.joinAsObserverButton.click()
  }

  /** Fills the create-topic form without submitting it (e.g. to configure the timer first). */
  async fillTopic(title: string, description?: string) {
    await this.topicTitleInput.fill(title)
    if (description) {
      await this.topicDescriptionInput.fill(description)
    }
  }

  async submitTopic() {
    await this.addTopicButton.click()
  }

  async createTopic(title: string, description?: string) {
    await this.fillTopic(title, description)
    await this.submitTopic()
  }

  async enableTimer(seconds: string) {
    await this.timerToggle.click()
    await this.timerSecondsInput.fill(seconds)
  }

  async selectTopic(title: string) {
    await this.topicTitle(title).click()
  }

  async vote(value: string) {
    await this.voteCard(value).click()
  }

  async revealVotes() {
    await this.revealButton.click()
  }

  async resetVotes() {
    await this.resetButton.click()
  }

  async saveNotes(text: string) {
    await this.editNotesButton.click()
    await this.notesInput.fill(text)
    await this.saveNotesButton.click()
  }

  async leave() {
    await this.leaveButton.click()
  }
}
