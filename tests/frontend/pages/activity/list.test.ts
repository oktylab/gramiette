import { describe, expect } from 'vitest'
import { profile } from '@/shared/schemas/profile/profile'
import { it } from '../../../plugins/it/activityPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the ways somebody went', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts those of this week, names each by its hour and its pace, and has the older ones a pull away', async ({
    page,
    went,
    at,
  }) => {
    await went(at(1.9))
    await went(at(1.4, 2900), '2026-12-28', '05')
    await went(at(2.1), '2026-12-27', '17')
    await went(at(6), '2026-12-15', '12')
    await went(at(1.5), '2026-12-14', '03')
    await page.open('/activity')
    expect(page.text(), 'since Monday, which is today').toMatch(
      /This week 2 activities Distance 6\.34 km Time 1 h 08 Burned \d+ kcal/,
    )
    expect(page.row('Morning walk Today 2.28 km')).toBe('Today 2.28 km')
    expect(page.has(/^Evening run/), 'out of reach until it is pulled up').toBe(false)

    await page.pull('Show more', -400)
    expect(page.row(/^Evening run/), 'from 7.2 km/h on').toBe('Yesterday 2.52 km')
    expect(page.row(/^Afternoon ride/)).toBe('15 Dec 7.20 km')
    expect(page.row(/^Night walk/)).toBe('14 Dec 1.80 km')
    await page.pull('Show less', 400)
    expect(page.has(/^Evening run/)).toBe(false)
    await page.tap('This week')
    await page.tap(/^Evening run/)
    expect(page.text()).toContain('Evening run Yesterday, 18:00 Distance 2.52 km Time 20:00')
    await page.tap('Back')
    await expect.poll(() => page.text()).toContain('This week 2 activities')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has nothing to pull up before the first one', async ({ page }) => {
    await page.open('/activity')
    expect(page.text()).toContain('This week 0 activities Distance 0 m Time 0 s Burned 0 kcal')
    expect([page.has('Show more'), page.has('This week')]).toEqual([false, false])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('deletes one with a swipe and brings it back as it was', async ({ page, went, at }) => {
    await went(at(1.9))
    await page.open('/activity')
    await page.swipe(/^Morning walk/, -300)
    expect(page.text()).toContain('This week 0 activities')
    expect(page.text()).toContain('Morning walk Deleted Undo')
    await page.tap('Undo')
    expect(page.text()).toContain('This week 1 activity Distance 2.28 km')
    await page.tap(/^Morning walk/)
    expect(page.text(), 'with every place of it').toMatch(/Distance 2\.28 km Time 20:00 .*Climb 0 m/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the row of each other one where the newest is deleted', async ({ page, went, at }) => {
    await went(at(1.9))
    await went(at(2.1), '2026-12-27', '17')
    await page.open('/activity')
    await page.tap('This week')
    const rows = (): Element[] => [...document.querySelectorAll('[data-swipe]')]
    const [, other] = rows()
    await page.swipe(/^Morning walk/, -300)
    expect(rows(), 'not that of the deleted one with another in it, which would fold and open again').toEqual([other])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has nothing to pull up for a single one, which is seen', async ({ page, went, at }) => {
    await went(at(1.9))
    await page.open('/activity')
    expect(page.text()).toContain('This week 1 activity')
    expect([page.has('Show more'), page.has('This week')]).toEqual([false, false])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('comes down when the last ones of a pulled up list are deleted', async ({ page, went, at }) => {
    await went(at(1.9))
    await went(at(2.1), '2026-12-27', '17')
    await page.open('/activity')
    await page.tap('This week')
    expect(page.has('Show less')).toBe(true)
    for (const name of [/^Evening run/, /^Morning walk/]) await page.swipe(name, -300)
    expect(page.text()).toContain('This week 0 activities')
    expect(page.has('Show less'), 'nothing is there to be up for').toBe(false)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('speaks French, and counts in miles, feet and kilojoules for whoever wants that', async ({
    app,
    page,
    went,
    at,
  }) => {
    await app.ask(profile.change, { body: { locale: 'fr', unitSystem: 'imperial', energyUnit: 'kj' } })
    await went(at(1.4, 100))
    await went(at(2.1), '2026-12-28', '05')
    const ride = await went(at(6), '2026-12-28', '06')
    await page.open('/activity')
    expect(page.text()).toMatch(/Cette semaine 3 activités Distance 6,13 mi Durée 42 min Dépensé [\d\s]+ kJ/)
    await page.tap('Cette semaine')
    expect(page.row(/^Marche du matin/)).toBe("Aujourd'hui 459 ft")
    expect(page.row(/^Course du matin/)).toBe("Aujourd'hui 1,57 mi")
    await page.open(`/activity?id=${ride}`)
    expect(page.text()).toContain('Sortie à vélo du matin')
  })
})
