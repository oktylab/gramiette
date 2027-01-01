import { describe, expect } from 'vitest'
import { newcomer } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the pages under Progress', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('each have a way back to the page above', async ({ app, page }) => {
    await newcomer(app)
    const above = {
      '/progress/checkin': '/progress',
      '/progress/drinks': '/progress',
      '/body': '/progress',
      '/nutrients': '/progress',
      '/nutrients/iron': '/nutrients',
    }
    for (const [address, place] of Object.entries(above)) {
      await page.open(address)
      const arrow = document.querySelector('[data-page]:not([style*="display: none"]) [data-back]')
      expect.soft(arrow?.getAttribute('data-back'), address).toBe(place)
    }
  })
})
