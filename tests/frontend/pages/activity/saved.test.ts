import { describe, expect } from 'vitest'
import { fixesOf } from '../../../plugins/builders/fixes'
import { it } from '../../../plugins/it/activityPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('a way afterwards', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('shows its figures, and in its charts the place, speed and height at each moment', async ({
    page,
    went,
    withMap,
  }) => {
    const id = await went(
      fixesOf(1201, (t) => ({ north: 1.4 * t + 1.4 * Math.max(0, t - 1080), ground: 100 + t / 30, h: 100 + t / 30 })),
    )
    await page.open(`/activity?id=${id}`)
    await withMap()
    expect(page.text()).toMatch(
      /Morning walk Today, 09:00 .*Distance 1\.85 km Time 20:00 Burned \d+ kcal Climb 40 m Pace 10:49 \/km/,
    )
    expect(page.text(), 'the charts are in the technical view').not.toMatch(/Speed|Height/)

    await page.tap('Sensors')
    for (const key of Array.from({ length: 6 }, () => 'ArrowLeft')) await page.press('Route', key)
    expect(page.text()).toContain('09:19:00')
    expect(page.text(), 'the last two minutes went twice as fast').toMatch(/Route 1\.68 km Speed 10(\.1)? km\/h/)
    for (const key of Array.from({ length: 24 }, () => 'ArrowLeft')) await page.press('Speed', key)
    expect(page.text(), 'and what lies before them slower').toMatch(
      /09:15:00 .*Route 1\.26 km Speed 5 km\/h Height 130 m/,
    )
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is called a ride once somebody says so, and comes back when it was deleted', async ({
    page,
    went,
    at,
    withMap,
  }) => {
    const id = await went(at(2.1))
    await page.open(`/activity?id=${id}`)
    await withMap()
    const burned = (): number => Number(/Burned (\d+) kcal/.exec(page.text())?.[1])
    const onFoot = burned()
    await page.tap(/^Activity/, 'By bike')
    expect(page.text()).toMatch(/Morning ride .*Speed 7\.6 km\/h/)
    expect(page.text(), 'a rider has no pace').not.toContain('Pace')
    expect(burned(), 'less than half of the work').toBeLessThan(onFoot / 2 + 10)
    await page.tap('Delete')
    expect(page.text()).toMatch(/This week 0 activities .*Morning ride Deleted Undo/)
    await page.tap('Undo')
    expect(page.text()).toMatch(/This week 1 activity .*Morning ride Today 2\.52 km/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is exported alone from its page, without a list to pick it from', async ({ page, went, at, withMap }) => {
    await went(at(1.4), '2026-12-27')
    await page.open(`/activity?id=${await went(at(1.4))}`)
    await withMap()
    await page.tap('Export')
    await expect
      .poll(page.sheet, { timeout: 3000 })
      .toMatch(/^Export gramiette-2026-12-28-0900-[\da-f]{4}\.gpx \d+ KB Save$/)
    await page.tap('Close')
    expect(page.sheet()).toBe('')
    expect(page.text()).toContain('Morning walk')
  })
})
