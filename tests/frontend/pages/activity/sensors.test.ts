import { describe, expect, vi } from 'vitest'
import { clockLine, compassLine, lineOf, stepLines } from '../../../plugins/builders/recording'
import { HEARD_FROM, networkLines } from '../../../plugins/builders/recorderLines'
import { it as base } from '../../../plugins/it/recordingPages'
import { allDrawnAndQuiet } from '../../../plugins/screen/screenProbe'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'said',
    () =>
      (name: string): string | null | undefined =>
        document.querySelector(`[role=slider][aria-label="${name}"]`)?.getAttribute('aria-valuetext'),
  )
  .extend('pathsOf', () => (name: string): { line: number[][]; ghost: number[][]; now: number } => {
    const chart = document.querySelector(`[role=slider][aria-label="${name}"]`)
    const pointsOf = (path: Element | undefined): number[][] =>
      (path?.getAttribute('d') ?? '')
        .replace('M', '')
        .split('L')
        .map((point) => point.split(' ').map(Number))
    const lines = [...(chart?.querySelectorAll('path.fill-none') ?? [])]
    const hand = chart?.querySelector('g[style]')?.getAttribute('style') ?? ''
    return {
      line: pointsOf(lines.findLast((path) => !path.closest('.text-card-3'))),
      ghost: pointsOf(lines.find((path) => path.closest('.text-card-3'))),
      now: Number(/translateX\(([\d.]+)px/.exec(hand)?.[1]),
    }
  })
  .extend('circlesAfter', ({ pen }) => async (act: () => unknown): Promise<string[]> => {
    pen.circles.length = 0
    await act()
    await allDrawnAndQuiet()
    await vi.waitUntil(() => pen.circles.length)
    const inks = { gps: '#5c5b58', network: '#178f78' }
    return Object.entries(inks).flatMap(([name, ink]) => (pen.circles.includes(ink) ? [name] : []))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what the sensors say on the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is a circle for each that gives a place, before a start, in a recording and in the history', async ({
    page,
    phone,
    walker,
    hasMap,
    circlesAfter,
  }) => {
    hasMap()
    const hears = (): void => {
      phone.notice({ provider: 'gps', ...HEARD_FROM, acc: 25 })
      phone.notice({ provider: 'network', lat: HEARD_FROM.lat + 2e-4, lon: HEARD_FROM.lon, acc: 45, isBeside: true })
      phone.notice({ provider: 'passive', ...HEARD_FROM, acc: 90, isBeside: true })
    }
    await page.open('/activity')
    await walker.isThere(25)
    expect(await circlesAfter(hears), 'before the start').toEqual(['gps', 'network'])
    await page.tap('Start')
    phone.lines.push(...networkLines([20, 50], { off: 30 }, phone.startedAt))
    await walker.goes(60)
    expect(await circlesAfter(hears), 'while it is recorded').toEqual(['gps', 'network'])
    await page.tap('Sensors')
    expect(await circlesAfter(hears), 'with the technical view').toEqual(['gps', 'network'])
    expect(await circlesAfter(() => page.press('Speed', 'ArrowLeft')), 'a moment ago').toEqual(['gps', 'network'])
    await page.tap('Sensors')
    await page.tap('Pause')
    await page.tap('Finish')
    await page.tap('Sensors')
    expect(await circlesAfter(() => page.press('Speed', 'ArrowLeft')), 'afterwards').toEqual(['gps', 'network'])
    await page.swipe('Speed', -400)
    await page.press('Speed', 'ArrowRight')
    expect(await circlesAfter(() => page.press('Speed', 'ArrowLeft')), 'only what was heard by then').toEqual(['gps'])
  })
})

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
  it('has a chart for each sensor of the phone from the first second, and none for one it lacks', async ({
    page,
    phone,
    walker,
    hasMap,
  }) => {
    hasMap()
    const names = (): (string | null)[] =>
      [...document.querySelectorAll('[role=slider]')].map((chart) => chart.getAttribute('aria-label'))
    const sensor = { name: 'made up', vendor: 'test', type: 0, stringType: 'test' }
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    phone.lines.push(lineOf('sensors', { compass: sensor, stepDetector: sensor, stepCounter: sensor }))
    await walker.goes(5)
    await page.tap('Sensors')
    const usual = ['Route', 'Speed', 'Height', 'GPS']
    expect(names(), 'nothing was heard of the last three yet').toEqual([...usual, 'Network', 'Compass', 'Steps'])
    await page.tap('Sensors')
    await page.tap('Pause')
    await page.tap('Finish')
    await page.tap('Sensors')
    expect(names(), 'afterwards only what said something').toEqual(usual)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts the steps of the walk up to the moment that is looked at', async ({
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
    const { startedAt } = phone
    for (let i = 0; i < 180; i++) phone.lines.push(...stepLines(10 + i / 2, 8000 + i, startedAt))
    await walker.goes(120)
    await page.tap('Sensors')
    expect(said('Steps'), 'not those since the phone was started').toBe('Steps 180')
    await page.swipe('Steps', -400)
    expect(said('Steps'), 'no step was felt yet').toBe('Steps')
    await page.tap('Sensors')
    await page.tap('Pause')
    await page.tap('Finish')
    await page.tap('Sensors')
    expect(said('Steps'), 'the saved recording says the same').toBe('Steps 180')
    await page.swipe('Steps', -400)
    for (let i = 0; i < 3; i++) await page.press('Steps', 'ArrowRight')
    expect(said('Steps'), 'those of the first half minute').toMatch(/^Steps [1-6]\d$/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts what the counter of the phone counted, and shows apart which steps came one by one', async ({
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
    const counted = (t: number, sinceBoot: number): string => stepLines(t, sinceBoot, phone.startedAt)[1]
    const bars = (): { light: number; strong: number } => {
      const all = [...document.querySelectorAll('[role=slider][aria-label="Steps"] rect')]
      const light = all.filter((bar) => bar.hasAttribute('opacity')).length
      return {
        light,
        strong: all.filter((bar) => bar.closest('g')?.getAttribute('fill')?.includes('label')).length - light,
      }
    }
    const sensor = { name: 'made up', vendor: 'test', type: 19, stringType: 'test' }
    phone.lines.push(lineOf('sensors', { stepCounter: sensor }), counted(0.1, 5000))
    await walker.goes(5)
    await page.tap('Sensors')
    expect(said('Steps'), 'the count since the phone was started says nothing yet').toBe('Steps')
    phone.lines.push(...stepLines(20, 5012, phone.startedAt), ...stepLines(21, 5013, phone.startedAt))
    await walker.goes(25)
    expect(said('Steps'), 'eleven were walked before the phone spoke of the first').toBe('Steps 13')
    expect(bars().light, 'light up to the whole count').toBeGreaterThan(0)
    expect(bars().strong, 'and strong up to those that were told').toBe(bars().light)
    phone.lines.push(clockLine('pause', 26, phone.startedAt), clockLine('resume', 28, phone.startedAt))
    phone.lines.push(counted(28.1, 5100), ...stepLines(29, 5101, phone.startedAt))
    await walker.goes(5)
    expect(said('Steps'), 'without those of the pause').toBe('Steps 14')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws the line up to now, and dims only what is still to come, which stands where it is', async ({
    page,
    walker,
    hasMap,
    pathsOf,
  }) => {
    hasMap()
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Start')
    await page.tap('Sensors')
    const whole = pathsOf('Height').ghost
    expect(whole.length).toBeGreaterThan(20)
    await walker.goes(20)
    const soon = pathsOf('Height')
    expect(soon.line.at(-1)?.[0], 'no gap before the dot').toBeCloseTo(soon.now, 0)
    expect(soon.ghost[0]?.[0], 'apart from the line').toBeGreaterThan(soon.now + 5)
    await walker.goes(15)
    const later = pathsOf('Height')
    expect(later.line.at(-1)?.[0], 'still none').toBeCloseTo(later.now, 0)
    expect(later.ghost.length).toBeGreaterThan(5)
    const stood = later.ghost.slice(1).map(String)
    expect(stood, 'no point of it has moved').toEqual(whole.slice(-stood.length).map(String))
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
    expect(said('Steps'), 'nor asked for them').toBeUndefined()
    expect(said('GPS')).toMatch(/^GPS \d+ m$/)
    for (let i = 0; i < 30; i++) await page.press('Speed', 'ArrowLeft')
    expect(said('GPS'), 'fifty seconds into the pause').toBe('GPS 50 s ago')
    expect(said('Speed'), 'every chart says it the same way').toBe('Speed 50 s ago')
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
