import { describe, expect, vi } from 'vitest'
import { compassLine } from '../../../plugins/builders/recording'
import { networkLines } from '../../../plugins/builders/recorderLines'
import { it as base } from '../../../plugins/it/recordingPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'said',
  () =>
    (name: string): string | null | undefined =>
      document.querySelector(`[role=slider][aria-label="${name}"]`)?.getAttribute('aria-valuetext'),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the technical view of a recording', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says what each sensor said, now and at the moment under the finger, and the same in the history', async ({
    page,
    phone,
    walker,
    hasMap,
    said,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.goes(5)
    const { startedAt } = phone
    phone.lines.push(...networkLines([10, 110], { acc: 45, off: 30 }, startedAt))
    const unsaid = networkLines([114], { off: 30 }, startedAt).map((line) => line.replace(/,"accuracy":\d+/, ''))
    phone.lines.push(...unsaid)
    phone.lines.push(...Array.from({ length: 120 }, (_, t) => compassLine(t, t < 60 ? 0 : 90, startedAt)))
    await walker.goes(115)
    const simple = page.text()
    await page.tap('Sensors')
    expect(page.isOn('Sensors')).toBe(true)
    expect(page.text(), 'the charts take the room of the button and of the figures').not.toMatch(/Pause|Distance|20×/)
    expect(said('Route')).toMatch(/^Route 1[56]\d m$/)
    expect(said('GPS')).toBe('GPS 5 m')
    expect(said('Network'), 'how far off the phone says it may be, not how far from the line').toBe('Network 45 m')
    expect(said('Speed')).toBe('Speed 5 km/h')
    expect(said('Height')).toBe('Height 100 m')
    expect(said('Compass')).toBe('Compass E')

    await page.swipe('Compass', -400)
    expect(said('Compass'), 'the charts go together').toBe('Compass N')
    expect(said('Network'), 'the network was not heard yet').toBe('Network')
    const then = /\b12:00:0\d\b/.exec(page.text())?.[0] ?? ''
    expect(then, 'the moment is told').not.toBe('')
    await walker.goes(30)
    expect(page.text(), 'the walk goes on, the moment stays').toContain(then)
    await page.press('Compass', 'ArrowRight')
    expect(page.text(), 'ten seconds').not.toContain(then)
    await page.swipe('Compass', -400)
    await page.swipe('Compass', 400)
    expect(page.text(), 'the right end is now').not.toContain(then)
    expect(said('Compass'), 'nothing was heard of it for half a minute').toMatch(/^Compass 3\d s ago$/)
    await page.tap('Sensors')
    expect(page.text()).toMatch(/Distance .*Pause/)
    expect(simple).toMatch(/Distance .*Pause/)

    await page.tap('Pause')
    await page.tap('Finish')
    expect(page.text()).toMatch(/Afternoon walk Today/)
    await page.tap('Sensors')
    expect(page.text(), 'nothing of the walk but its charts').not.toMatch(/Distance/)
    await page.swipe('Speed', -400)
    expect(said('Compass'), 'the saved recording says the same').toBe('Compass N')
    expect(page.text()).toContain(then)
    await page.tap('Sensors')
    expect(page.text()).toMatch(/Distance/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has no chart for what was not heard, and says since when a sensor is silent', async ({
    page,
    went,
    stopped,
    said,
  }) => {
    await page.open(`/activity?id=${await went(stopped)}`)
    await page.tap('Sensors')
    expect(said('Compass'), 'the phone had none').toBeUndefined()
    expect(said('Pressure')).toBeUndefined()
    expect(said('GPS')).toMatch(/^GPS \d+ m$/)
    for (let i = 0; i < 30; i++) await page.press('Speed', 'ArrowLeft')
    expect(said('GPS'), 'fifty seconds into the pause').toBe('GPS 50 s ago')
    expect(said('Speed')).toBe('Speed')
    await page.swipe('Speed', -40)
    expect(said('Speed'), 'where somebody stood').toBe('Speed 0 km/h')
    expect(said('Height')).toMatch(/^Height 10\d m$/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('asks nothing of GPS and the compass for a way that is over, while the recording beside it goes on', async ({
    page,
    phone,
    walker,
    hasMap,
    went,
    stopped,
    withMap,
  }) => {
    hasMap()
    const old = await went(stopped)
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await walker.goes(20)
    expect(phone.isWatched).toBe(true)
    const { clock } = phone
    await page.open(`/activity?id=${old}`)
    await withMap()
    await vi.waitFor(() => expect(phone.isWatched).toBe(false), 5000)
    await page.tap('Sensors')
    await page.tap('Play')
    await walker.waits(5)
    expect(phone.isWatched, 'nor for its technical view').toBe(false)
    expect(phone.clock, 'the recording was not touched').toBe(clock)
    await page.open('/activity')
    expect(page.text()).toMatch(/On foot .*Pause/)
    expect(phone.isWatched).toBe(true)
  })
})
