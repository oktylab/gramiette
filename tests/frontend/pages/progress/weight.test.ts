import { describe, expect, vi } from 'vitest'
import { type Reading, readings } from '@/shared/schemas/body/readings'
import { goals } from '@/shared/schemas/energy/goals'
import { type ProfileInput, profile } from '@/shared/schemas/profile/profile'
import { person } from '../../../plugins/builders/pastWeeks'
import { losing } from '../../../plugins/builders/planned'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('starts', ({ app }) => async (change: ProfileInput = {}): Promise<void> => {
    await app.ask(profile.change, { body: { ...change, settings: { onboarded: true, ...change.settings } } })
  })
  .extend('weighs', ({ app }) => async (weights: Record<string, number>): Promise<void> => {
    for (const [date, value] of Object.entries(weights))
      await app.ask(readings.add, { body: { date, kind: 'weight', value } })
  })
  .extend('kept', ({ app }) => async (): Promise<Pick<Reading, 'date' | 'value'>[]> => {
    const { items } = await app.ask(readings.list, { query: { from: '2026-01-01', to: '2026-12-31' } })
    return items.map(({ date, value }) => ({ date, value }))
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the weight', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is asked for first, and stands there once it is logged', async ({ page, starts, kept }) => {
    await starts()
    await page.open('/progress')
    expect(page.text()).toMatch(
      /^Progress See where you are heading Finish your profile Weight Log weight Nutrients Measurements Drinks/,
    )
    await page.tap('Log weight')
    await page.type('Weight', '71.46')
    await page.tap('Save')
    expect(page.text(), 'one weight has no change and no chart').toContain('Weight 71.5 kg Nutrients')
    expect(await kept()).toEqual([{ date: TODAY, value: 71.46 }])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told for the days that are shown, and every page shows the same days', async ({ page, starts, weighs }) => {
    await starts()
    await weighs({ '2026-08-01': 82, '2026-10-12': 80.5, '2026-12-01': 80, '2026-12-14': 79.6, [TODAY]: 79 })
    await page.open('/progress')
    const month = 'Mon 28 Dec 79.0 kg Mon 14 Dec 79.6 kg Tue 1 Dec 80.0 kg'
    expect(page.text()).toContain(`Weight 79 kg Over 27 days −1 kg Weight Date Scale ${month} Nutrients`)
    await page.tap('30 days')
    const long = '3 months 30 Sept to 28 Dec Everything 1 Aug to 28 Dec Own dates 29 Nov to 28 Dec'
    expect(page.sheet()).toBe(`Show 7 days 22 Dec to 28 Dec 30 days 29 Nov to 28 Dec ${long}`)
    await page.tap(/^Everything/)
    expect(page.text()).toContain(
      `Over 5 months −3 kg Weight Date Scale ${month} Mon 12 Oct 80.5 kg Sat 1 Aug 82.0 kg Nutrients`,
    )

    await page.tap('Everything')
    await page.tap(/^3 months/)
    expect(page.text()).toContain('Over 11 weeks −1.5 kg')
    await page.tap('3 months')
    await page.tap(/^Own dates/)
    await page.tap('Tuesday 1 December')
    await page.tap('Monday 14 December')
    await page.tap('Done')
    expect(page.text()).toMatch(/^Progress 1 Dec to 14 Dec .* Over 13 days −0.4 kg/)
    await page.open('/progress/drinks')
    expect(page.text()).toContain('Drinks 1 Dec to 14 Dec No drinks in these days')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('can be taken out of the list, and put back', async ({ page, starts, weighs, kept }) => {
    await starts()
    await weighs({ '2025-12-30': 84, '2026-12-14': 79.6, [TODAY]: 79 })
    await page.open('/progress')
    await page.tap('Weigh-ins')
    expect(page.sheet()).toBe('Weigh-ins Mon 28 Dec 79.0 kg Mon 14 Dec 79.6 kg 30 Dec 2025 84.0 kg')
    await page.tap('Delete, Mon 14 Dec')
    expect(page.sheet()).toBe('Weigh-ins Mon 28 Dec 79.0 kg 30 Dec 2025 84.0 kg')
    expect(page.text()).toContain('79.6 kg Deleted Undo')
    expect(await kept()).toEqual([{ date: TODAY, value: 79 }])
    await page.tap('Undo')
    expect(await kept()).toEqual([
      { date: '2026-12-14', value: 79.6 },
      { date: TODAY, value: 79 },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is followed without its daily swings, to the goal of the way the person eats', async ({ app, page }) => {
    await losing(app, { days: 40, burn: 2900, kcal: 2250 })
    await page.open('/progress')
    await page.tap('Trend')
    const ahead = 'The dashed line is where the way you eat now leads.'
    expect(page.sheet()).toContain(`about 0.3 kg today. ${ahead} Scale today 80.1 kg Read more`)
    await page.tap('Close')
    await page.tap('30 days')
    await page.tap(/^This goal/)
    expect(page.text(), 'since the day it began').toMatch(/^Progress This goal .* Weight 79.7 kg Over 39 days −0.2 kg/)
    expect(page.text(), 'who holds the weight gets nowhere').not.toContain('at this rate')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('of somebody who holds it is in the range or not', async ({ app, page, weighs }) => {
    await person({ heightCm: null })
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    await weighs({ '2026-12-24': 70.5, '2026-12-25': 72, '2026-12-26': 70, '2026-12-27': 69.8, [TODAY]: 70 })
    await app.ask(goals.add, { query: { date: TODAY }, body: { kind: 'maintain', pctPerWeek: 0, targetKg: 70 } })
    await page.open('/progress')
    expect(page.text(), 'one percent of 70 kg around it').toContain('Weight 70 kg Days in range 4 of 5')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is in pounds for who weighs in pounds', async ({ page, starts, weighs, kept }) => {
    await starts({ unitSystem: 'imperial' })
    await weighs({ '2026-12-01': 80, '2026-12-27': 79 })
    await page.open('/progress')
    expect(page.text()).toContain('Weight 174.2 lb Over 26 days −2.2 lb')
    await page.tap('Log weight')
    expect(page.value('Weight'), 'it begins with the last one').toBe('174.2')
    await page.type('Weight', '170')
    await page.tap('Save')
    expect((await kept()).at(-1)?.value).toBeCloseTo(77.11, 2)
    expect(page.text()).toContain('Mon 28 Dec 170.0 lb')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('before the hour a day begins at belongs to the evening before', async ({ page, starts, kept }) => {
    await starts({ settings: { dayStartHour: 3 } })
    const logAt = async (hour: number, minute: number, kg: string): Promise<void> => {
      vi.setSystemTime(new Date(2026, 11, 31, hour, minute))
      await page.open('/progress')
      await page.tap('Log weight')
      await page.type('Weight', kg)
      await page.tap('Save')
    }
    await logAt(2, 59, '71')
    await page.open('/you')
    await logAt(3, 0, '70')
    expect(await kept()).toEqual([
      { date: '2026-12-30', value: 71 },
      { date: '2026-12-31', value: 70 },
    ])
  })
})
