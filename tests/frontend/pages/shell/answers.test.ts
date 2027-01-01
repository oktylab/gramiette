import { describe, expect, vi } from 'vitest'
import { days } from '@/shared/schemas/diary/days'
import { profile } from '@/shared/schemas/profile/profile'
import { newcomer } from '../../../plugins/builders/planned'
import { it } from '../../../plugins/onPages'
import { noRoomLeft, refusesOnce } from '../../../plugins/phoneTrouble'
import { answersLate } from '../../../plugins/slowEngine'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a page asks for', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes without a network, and what went wrong is asked again with a tap', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/you')
    window.dispatchEvent(new Event('offline'))
    page.mayBeRefused()
    refusesOnce()
    await page.open('/library')
    expect(page.text()).toBe('Foods and recipes Something went wrong. Try again')
    await page.tap('Try again')
    window.dispatchEvent(new Event('online'))
    expect(page.has('Try again')).toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('that never comes at the start is said, and a tap starts the app again', async ({ page }) => {
    const starts = ['the first']
    vi.spyOn(location, 'reload').mockImplementation(() => void starts.push('by the tap'))
    page.mayBeRefused()
    refusesOnce()
    await page.open('/')
    expect(page.text()).toBe('Close the app fully and open it again broken Try again')
    await page.tap('Try again')
    expect(starts).toEqual(['the first', 'by the tap'])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a tap changes', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has both of two quick taps while the phone is slow', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/look')
    answersLate(80)
    await page.tap('Coral', 'Olive', 'Coral')
    expect([page.isOn('Coral'), page.isOn('Olive')]).toEqual([true, false])
    expect((await app.ask(profile.get, {})).item.settings.accent).toBe('coral')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back when it is refused, and says so', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/look')
    await noRoomLeft()
    await page.tap('Theme')
    await page.tap('Dark')
    expect(page.row('Theme')).toBe('System')
    expect(page.text()).toContain('Something went wrong.')
    await page.tap('Olive')
    expect(page.isOn('Yellow'), 'nor does a colour stay that is not kept').toBe(true)
    expect(document.documentElement.dataset.accent).toBeUndefined()
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays as the last tap said when an older one is refused', async ({ app, page }) => {
    await newcomer(app)
    await page.open('/settings/look')
    refusesOnce()
    await page.tap('Coral', 'Olive')
    expect([page.isOn('Coral'), page.isOn('Olive')]).toEqual([false, true])
    expect((await app.ask(profile.get, {})).item.settings.accent).toBe('olive')
    await page.open('/')
    await page.tap('About this day')
    refusesOnce()
    await page.tap('Salty food', 'Travel')
    expect([page.isOn('Salty food'), page.isOn('Travel')]).toEqual([true, true])
    expect((await app.ask(days.get, { params: { date: '2026-12-28' } })).item.tags).toEqual(['salty', 'travel'])
  })
})
