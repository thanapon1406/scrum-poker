/**
 * Small stubs for browser APIs that jsdom does not implement
 * (clipboard, alert, confirm, window.open). Each stub returns the jest mocks
 * it created so tests can assert on calls.
 */

export function stubClipboard() {
  const writeText = jest.fn((text: string) => Promise.resolve(undefined))
  const write = jest.fn((items: unknown[]) => Promise.resolve(undefined))
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText, write },
  })
  return { writeText, write }
}

export function stubAlert() {
  return jest.spyOn(window, 'alert').mockImplementation(() => {})
}

export function stubConfirm(result: boolean) {
  return jest.spyOn(window, 'confirm').mockReturnValue(result)
}

export function stubWindowOpen() {
  const openedWindow = {
    document: { write: jest.fn(), close: jest.fn() },
    focus: jest.fn(),
    print: jest.fn(),
    close: jest.fn(),
  }
  const open = jest
    .spyOn(window, 'open')
    .mockReturnValue(openedWindow as unknown as Window)
  return { open, openedWindow }
}

/** Simulates being on a room page, e.g. `/room/ABC123`. */
export function setLocation(pathname: string) {
  window.history.pushState({}, '', pathname)
}
