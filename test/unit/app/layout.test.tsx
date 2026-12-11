import { render } from '@testing-library/react'
import RootLayout, { metadata } from '@/app/layout'

/**
 * TC-PLAN226 pins the document shell: language attribute (accessibility and
 * SEO), the children slot, and the metadata fields the study page shows.
 */
describe('root layout', () => {
  it('TC-PLAN226: renders an English document shell that contains its children', () => {
    const { container } = render(
      <RootLayout>
        <p>voting board</p>
      </RootLayout>,
    )

    const html = container.querySelector('html')
    expect(html?.getAttribute('lang')).toBe('en')
    expect(container.querySelector('body')).not.toBeNull()
    expect(container.textContent).toContain('voting board')
  })

  it('TC-PLAN227: declares the application title and estimation keywords', () => {
    expect(metadata.title).toBeTruthy()
    expect(metadata.keywords).toEqual(
      expect.arrayContaining(['planning poker', 'scrum', 'agile', 'estimation']),
    )
    expect(typeof metadata.description).toBe('string')
  })
})
