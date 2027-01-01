import { describe, expect, vi } from 'vitest'
import { activities } from '@/shared/schemas/activity/activities'
import { HEARD_FROM } from '../../../plugins/builders/recorderLines'
import { it } from '../../../plugins/it/recordingPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the look of the map', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is kept, and fine tuning has only what is on the map', async ({ page, walker }) => {
    await page.open('/activity')
    await walker.isThere()
    await page.tap('Map')
    expect(['3D', 'Buildings', 'Names', 'GPS points', 'Auto'].map((name) => page.isOn(name))).toEqual([
      true,
      true,
      true,
      true,
      true,
    ])
    expect(page.has('Reset fine tuning'), 'nothing was tuned').toBe(false)
    await page.tap('Fine tuning')
    await page.press('Edge', 'ArrowRight')
    expect(page.has('Edge, Back to normal')).toBe(true)
    expect(page.has(/^Width, 5.px$/), 'the others are as they were').toBe(true)
    await page.tap('View')
    for (const name of ['Tilt, 50°', 'Lens, 37°', 'Direction, NW', 'Map, 2×'])
      expect.soft(page.has(name), name).toBe(true)
    for (const key of ['ArrowRight', 'ArrowUp', 'ArrowLeft']) await page.press('Direction', key)
    await page.tap('Direction, Back to normal')
    expect(page.has('Direction, NW')).toBe(true)
    await page.tap('Buildings')
    expect(page.sheet()).toContain(
      'Shape Height Round edges Colours Colour Variety Strength Brightness Where they show From zoom Distance',
    )
    await page.tap('Back')
    await page.tap('Buildings')
    await page.tap('Fine tuning')
    expect(page.has('Buildings'), 'no amounts for what is not there').toBe(false)
    await page.tap('Back')
    await page.tap('Reset fine tuning')
    expect([page.has('Reset fine tuning'), page.has('Undo')]).toEqual([false, true])
    await page.tap('Undo')
    await page.tap('Fine tuning')
    expect(page.has('Edge, Back to normal'), 'as it was tuned').toBe(true)
    await page.tap('Close')
    await page.open('/')
    await page.open('/activity')
    await page.tap('Map')
    expect(page.isOn('Buildings')).toBe(false)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the map of a place', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how big it is, comes, stops when told, goes on from there, and holds the line to its streets', async ({
    app,
    page,
    walker,
    server,
  }) => {
    await page.open('/activity')
    await walker.isThere()
    await expect.poll(() => page.has('Download map, Paris')).toBe(true)
    await page.tap('Download map')
    expect(page.sheet()).toBe('Paris Streets ~7.5 MB Houses ~2.6 MB Hills ~1.2 MB Download ~11 MB')
    await page.tap('Download ~11 MB')
    await expect.poll(() => page.text()).toMatch(/Start|Map \d\d%/)
    expect(page.sheet()).toMatch(/ Stop$/)
    await page.tap('Stop')
    expect(page.sheet(), 'what came stays').toMatch(/ Download map$/)
    server.resolve()
    await page.tap('Download map')
    await expect.poll(() => page.has('Start'), { timeout: 5000 }).toBe(true)
    await expect.poll(() => page.has('Download map, Paris'), { message: 'the pin is gone' }).toBe(false)

    await page.tap('Start')
    for (const [seconds, east] of [
      [40, 0],
      [20, 0.3],
      [160, 0],
      [20, -0.3],
      [40, 0],
    ] as const)
      await walker.goes(seconds, { east, acc: 9 })
    await page.tap('Pause')
    await page.tap('Finish')
    const [saved] = (await app.ask(activities.list, { query: { from: '2026-12-28', to: '2026-12-28' } })).items
    const { item } = await app.ask(activities.get, { params: { id: saved?.id ?? '' } })
    const off = item.track.lon.map((lon) => (lon - 2.35) * 73_160)
    expect(off.length).toBeGreaterThan(80)
    expect(Math.max(...off), 'six metres beside it, says the phone').toBeLessThan(3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('draws another town and another land for each other tile, and the same ones while the tile stays', async ({
    page,
    walker,
    server: _s,
    picks,
  }) => {
    const pictures = (): string[] =>
      [...document.querySelectorAll('[role=progressbar] > svg:first-of-type')].map(({ innerHTML }) => innerHTML)
    await page.open('/activity')
    await walker.isThere()
    await expect.poll(() => page.has('Download map, Paris')).toBe(true)
    await page.tap('Download map')
    const first = pictures()
    expect(first.length).toBe(3)
    await picks(HEARD_FROM)
    expect(pictures(), 'the same tile').toEqual(first)
    await picks({ lat: 38.72, lon: -9.14 })
    expect(pictures().map((picture, i) => picture === first[i])).toEqual([false, false, false])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('fills each of its three cards with what came of its own kind, and with nothing while nothing comes', async ({
    page,
    walker,
    server,
  }) => {
    const shares = (): string[] =>
      ['Streets', 'Houses', 'Hills'].map(
        (name) => document.querySelector(`[role=progressbar][aria-label=${name}]`)?.getAttribute('aria-valuenow') ?? '',
      )
    await page.open('/activity')
    await walker.isThere()
    await expect.poll(() => page.has('Download map, Paris')).toBe(true)
    await page.tap('Download map')
    expect(shares()).toEqual(['0', '0', '0'])
    server.came.clear()
    server.left = 78
    await page.tap('Download ~11 MB')
    await expect.poll(() => server.left).toBe(-4)
    const came = (kind: RegExp): number => [...server.came].filter((url) => kind.test(url)).length
    const said = [
      came(/ways.1[0-3]\//),
      Math.round((100 * came(/ways.14\//)) / 256),
      Math.round((100 * came(/mapterhorn.*\/1[0-2]\//)) / 36),
    ].map(String)
    await expect
      .poll(shares, { message: 'of 100 pieces with streets, 256 with houses and 36 with hills' })
      .toEqual(said)
    expect(new Set(said).size, 'each its own').toBe(3)
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(shares(), 'no card goes on by itself').toEqual(said)
    server.resolve()
    await expect.poll(() => page.has('Start'), { timeout: 5000 }).toBe(true)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says when there is no room for it, and that it needs a connection', async ({
    page,
    walker,
    server: _s,
    folder,
  }) => {
    folder.isFull = true
    await page.open('/activity')
    await walker.isThere()
    await expect.poll(() => page.has('Download map, Paris')).toBe(true)
    await page.tap('Download map')
    await page.tap('Download ~11 MB')
    await expect.poll(() => page.text()).toContain('Not enough space')
    expect(page.has('Start')).toBe(false)
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    window.dispatchEvent(new Event('offline'))
    await expect.poll(() => page.text()).toContain('No connection')
  })
})
