import { describe, expect, vi } from 'vitest'
import { allDrawnAndQuiet } from '../../../plugins/screen/screenProbe'
import { it as base } from '../../../plugins/it/activityPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('goes', () => async (seconds: number): Promise<void> => {
    vi.advanceTimersByTime(seconds * 1000)
    await allDrawnAndQuiet()
  })
  .extend(
    'said',
    () => (): string =>
      ['Route', 'Speed', 'GPS']
        .map((name) => document.querySelector(`[role=slider][aria-label="${name}"]`)?.getAttribute('aria-valuetext'))
        .join(', '),
  )
  .extend('opened', ({ page, went, stopped, withMap }) => async (): Promise<string> => {
    vi.useFakeTimers({
      toFake: ['Date', 'setInterval', 'clearInterval', 'performance'],
      now: Date.parse('2026-12-28T11:00:00Z'),
    })
    await page.open(`/activity?id=${await went(stopped)}`)
    await withMap()
    const simple = page.text()
    await page.tap('Sensors')
    return simple
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way that is played in its technical view', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('moves every chart at the pace that was chosen, and rests at its end', async ({ page, opened, goes, said }) => {
    await opened()
    const whole = said()
    const time = /\d\d:\d\d:\d\d/
    expect(whole).toMatch(/^Route 97\d m, /)
    expect(page.isOn('10×')).toBe(true)
    expect(page.text(), 'no moment is chosen yet').not.toMatch(time)
    await page.tap('1×')
    await page.tap('Play')
    await goes(100)
    expect(said()).toMatch(/^Route 1[34]\d m, Speed 5(\.1)? km\/h, GPS \d m$/)
    expect(page.text(), 'the head says the moment').toMatch(time)
    await page.tap('5×')
    await goes(44)
    expect(said(), 'he stood').toMatch(/^Route 4[12]\d m, Speed 0 km\/h, GPS \d m$/)
    await page.tap('Pause')
    const held = said()
    await goes(60)
    expect(said(), 'nothing goes on').toBe(held)

    await page.tap('Play')
    await page.tap('20×')
    await goes(60)
    expect(said(), 'it ends by itself').toBe(whole)
    expect(page.text()).not.toMatch(time)
    await page.tap('Play')
    await goes(1)
    expect(said(), 'and begins again').toMatch(/^Route [23]\d m, /)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('waits while a finger moves it, and goes back to the card with back', async ({ page, opened, goes, said }) => {
    const simple = await opened()
    const whole = said()
    await page.tap('20×')
    await page.tap('Play')
    await goes(9)
    const early = said()
    await page.pull('Speed', 300)
    expect(said(), 'a finger that scrolls the charts moves nothing').toBe(early)
    await page.swipe('Speed', -400, () => vi.advanceTimersByTime(9000))
    expect(said(), 'it goes on only when the finger is lifted').toMatch(/^Route \d m, /)
    expect(page.has('Pause')).toBe(true)
    await goes(9)
    expect(said()).toBe(early)
    await page.swipe('GPS', 400)
    await goes(1)
    expect(said(), 'the right end is the end').toBe(whole)
    expect(page.has('Play')).toBe(true)
    await page.tap('Back')
    expect(page.text(), 'back closes the charts and stays on the page').toBe(simple)
  })
})
