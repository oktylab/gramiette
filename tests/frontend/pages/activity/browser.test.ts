import { describe, expect } from 'vitest'
import { it } from '../../../plugins/it/activityPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way that is recorded in a browser', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is gone on with where it was when the page was closed in between', async ({ page, browser, hasMapIn }) => {
    hasMapIn({ set: (key, text) => localStorage.setItem(key, text) })
    await page.open('/activity')
    await browser.isThere()
    await page.tap('Start')
    await expect.poll(() => page.text(), { message: 'the place it has is the first one' }).toMatch(/On foot|Standing/)
    await browser.walks(120)
    expect(page.text()).toMatch(/On foot 5 km\/h .*Distance 16\d m/)
    await page.tap('Pause')
    await browser.walks(60)
    expect(page.text(), 'a pause hears nothing').toMatch(/Paused .*Distance 16\d m/)
    await page.open('/')
    browser.closes()
    await page.open('/activity')
    expect(page.text()).toMatch(/Paused .*Distance 16\d m/)
    await page.tap('Resume')
    await browser.walks(120)
    expect(page.text(), 'without what was walked in the pause').toMatch(/On foot 5 km\/h .*Distance 33\d m/)
    browser.places.fails(1)
    await browser.walks(0)
    expect(page.has('Location'), 'the browser took the place away').toBe(true)
    await page.tap('Pause')
    await page.tap('Finish')
    expect(page.text()).toMatch(/Afternoon walk .*Distance 33\d m .*Saved/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('cannot start where the browser may not say the place', async ({ page, browser }) => {
    browser.places.isAllowed = false
    await page.open('/activity')
    expect([page.has('Location'), page.has('Start')]).toEqual([true, false])
    expect(page.has('Steps'), 'a browser counts none').toBe(false)
    browser.places.isAllowed = true
    await page.tap('Location')
    expect(browser.places.watched).toBe(1)
  })
})
