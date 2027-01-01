import { describe, expect } from 'vitest'
import { fixesOf } from '../../../plugins/builders/fixes'
import { it as base } from '../../../plugins/it/activityPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend(
  'tiles',
  () => (): string[] =>
    [...document.querySelectorAll('[data-editing] button[aria-pressed]')].map(
      (tile) => tile.getAttribute('aria-label') ?? '',
    ),
)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way that is put right', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is cut where it changed, and each part says what it was', async ({ page, went, stopped, withMap, tiles }) => {
    await page.open(`/activity?id=${await went(stopped)}`)
    await withMap()
    await page.tap('Edit route')
    expect(tiles()).toEqual([
      'On foot, 09:00 to 09:04',
      'Standing, 09:04 to 09:10',
      'On foot, 09:10 to 09:12',
      'Paused, 09:12 to 09:14',
      'On foot, 09:14 to 09:16',
      'Unsure, 09:16 to 09:18',
    ])
    expect(page.isOn(/^Unsure,/), 'the first thing to look at').toBe(true)
    expect(page.has('Undo')).toBe(false)

    await page.tap(/^Standing,/)
    await page.press('End', 'ArrowRight')
    expect(page.text(), 'he stood 13 seconds longer, which were no walk').toContain('973 m 11:23')
    await page.press('End', 'ArrowLeft')
    await page.tap('Undo')
    await page.tap('Undo')
    expect(page.text()).toContain('976 m 11:36')

    await page.tap('On foot')
    expect(page.text(), 'the stand was a walk: five minutes more').toContain('16:38')
    await page.tap('Remove')
    expect(tiles()[1]).toBe('Removed, 09:04 to 09:10')
    expect(page.text(), 'and now it counts for nothing').toContain('974 m')
    await page.tap('Done')
    expect(page.text()).toMatch(/Morning walk Today, 09:00 .*Distance 974 m/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins earlier and ends later than the phone did, and what was added can be taken away', async ({
    page,
    went,
    stopped,
    withMap,
    tiles,
  }) => {
    await page.open(`/activity?id=${await went(stopped)}`)
    await withMap()
    await page.tap('Edit route')
    await page.tap('Add a part before')
    expect(tiles()[0]).toBe('On foot, 08:55 to 09:00')
    expect(page.text(), 'five minutes longer').toContain('16:36')
    await page.tap(/^Beginning,/)
    await page.tap('− Minute')
    await page.tap('Done')
    expect(tiles()[0]).toBe('On foot, 08:54 to 09:00')
    await page.tap(/^On foot, 08:54/)
    await page.tap('Remove')
    expect(tiles()[0], 'it is gone, not crossed out').toBe('On foot, 09:00 to 09:04')
    await page.tap('Add a part after')
    expect(tiles().at(-1)).toBe('On foot, 09:18 to 09:23')
    await page.tap('Done')
    expect(page.text(), 'beside the scale of the line').toContain('09:00 09:23')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says where the signal was lost, and lets somebody say how long that took and what it was', async ({
    page,
    went,
    withMap,
    tiles,
  }) => {
    const all = fixesOf(900, (t) => ({ north: 1.4 * t, east: t >= 600 ? 900 : 0, speed: 1.4 }))
    const heard = <V>(list: V[]): V[] => list.filter((_, i) => i < 200 || i >= 400)
    const { t, lat, lon, h, acc, air, speed } = all
    const lost = { t: heard(t), lat: heard(lat), lon: heard(lon), h: heard(h), acc: heard(acc), air: heard(air) }
    await page.open(`/activity?id=${await went({ ...all, ...lost, speed: heard(speed) })}`)
    await withMap()
    await page.tap('Edit route')
    expect(tiles()).toEqual(['On foot, 09:00 to 09:03', 'No signal, 09:03 to 09:06', 'On foot, 09:06 to 09:14'])
    expect(page.text(), 'the jump of 900 m is no way').toContain('1.26 km')
    await page.tap(/^On foot, 09:06/)
    await page.tap('Standing')
    expect(tiles().slice(1), 'nobody said so of the part before it').toEqual([
      'No signal, 09:03 to 09:06',
      'Standing, 09:06 to 09:14',
    ])
    await page.tap('Undo')
    await page.tap(/^No signal,/)
    await page.tap(/^Beginning,/)
    for (const name of ['− Minute', '− Minute', '+ Minute', '− Minute', '− Minute']) await page.tap(name)
    expect(page.sheet()).toBe('Beginning 09:00 Done')
    await page.tap('Done')
    expect(tiles(), 'what lies before it moves').toEqual([
      'On foot, 08:57 to 09:00',
      'No signal, 09:00 to 09:06',
      'On foot, 09:06 to 09:14',
    ])
    expect(page.text()).toContain('17:58')
    await page.tap('Standing')
    expect(tiles()[1]).toBe('Standing, 09:00 to 09:06')
    expect(page.text(), 'six minutes less').toContain('11:37')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the last of three quick taps, also when the first of them is refused', async ({
    page,
    went,
    stopped,
    withMap,
    tiles,
    refusesFirst,
  }) => {
    const id = await went(stopped)
    await page.open(`/activity?id=${id}`)
    await withMap()
    await page.tap('Edit route')
    await page.tap(/^Standing,/)
    const seen = refusesFirst(() => !!tiles()[1]?.startsWith('Removed'))
    await page.tap('On foot', 'Standing', 'Remove')
    expect(tiles()[1]).toBe('Removed, 09:04 to 09:10')
    expect(seen, 'the one in the middle is left out, and the refused one takes nothing back').toEqual([true, true])
    await page.open('/')
    await page.open(`/activity?id=${id}`)
    await withMap()
    await page.tap('Edit route')
    expect(tiles()[1], 'and it is kept').toBe('Removed, 09:04 to 09:10')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('cannot lose all of itself', async ({ page, went, at, withMap, tiles }) => {
    await page.open(`/activity?id=${await went(at(1.4, 600))}`)
    await withMap()
    await page.tap('Edit route')
    expect(tiles()).toEqual(['On foot, 09:00 to 09:10'])
    await page.tap('Remove')
    expect(page.text()).toContain('Nothing of the route would be left')
    await page.tap('Done')
    expect(page.text()).toMatch(/Distance 8(39|40) m Time 10:00/)
  })
})
