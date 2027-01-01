import { describe, expect, vi } from 'vitest'
import { activities } from '@/shared/schemas/activity/activities'
import { days } from '@/shared/schemas/diary/days'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { goals } from '@/shared/schemas/energy/goals'
import { targets } from '@/shared/schemas/energy/targets'
import { profile } from '@/shared/schemas/profile/profile'
import { addDays } from '@/shared/utils/days'
import type { WeekStart } from '@/shared/utils/weeks'
import { fixesOf } from '../../../plugins/builders/fixes'
import { finishWith } from '../../../plugins/builders/recording'
import { ate, weighed } from '../../../plugins/builders/pastWeeks'
import { losing, newcomer } from '../../../plugins/builders/planned'
import { TODAY } from '../../../plugins/clock'
import { it as base } from '../../../plugins/onPages'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('eats', ({ app }) => async (date: string, mealSlot: string, nutrients: Record<string, number>) => {
    const meal = { custom: { name: 'Bowl', nutrients }, amount: 1, unit: 'serving', sourceKind: 'custom' } as const
    await app.ask(diaryEntries.add, { body: { date, mealSlot, ...meal } })
  })
  .extend('threeDays', ({ app, eats }) => async (weekStart: WeekStart): Promise<void> => {
    await newcomer(app, { settings: { weekStart } })
    const day = { energy: 2000, protein: 100, carbohydrate: 200, fat: 80 }
    await app.ask(targets.save, { params: { date: '2026-12-01' }, body: { targets: day } })
    await eats('2026-12-22', 'lunch', { energy: 1500, protein: 90, carbohydrate: 100, fat: 50 })
    for (const date of ['2026-12-26', '2026-12-27']) {
      await eats(date, 'breakfast', { energy: 900, protein: 40, carbohydrate: 80, fat: 40 })
      await eats(date, 'lunch', { energy: 900, protein: 27, carbohydrate: 80, fat: 40 })
      await eats(date, 'dinner', { energy: 500, protein: 28, carbohydrate: 80, fat: 10 })
    }
  })
  .extend('twoWeeks', ({ app }) => async (kcal: number[]): Promise<void> => {
    const id = await newcomer(app)
    for (let back = 1; back <= kcal.length; back++) await weighed(id, addDays(TODAY, -back), 70)
    await ate(id, addDays(TODAY, -kcal.length), kcal)
    await app.ask(goals.add, { query: { date: TODAY }, body: { kind: 'maintain', pctPerWeek: 0, targetKg: 70 } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what is eaten and burned', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is told as an average day, and says how sure it is', async ({ page, threeDays }) => {
    await threeDays('monday')
    await page.open('/progress')
    expect(page.text(), 'without a goal there is no day for a check-in').toMatch(
      /^Progress Getting to know you Weight 70 kg/,
    )
    expect(page.text(), 'an average of 6,100 kcal in three days').toContain(
      'Energy Eaten a day 2,030 kcal Burned a day ~ 2,090 kcal Energy Date Eaten Daily target ' +
        'Sun 27 Dec 2,300 kcal 2,000 kcal Sat 26 Dec 2,300 kcal 2,000 kcal Tue 22 Dec 1,500 kcal 2,000 kcal',
    )
    expect(page.text(), 'with what was planned for it').toContain(
      'Average day On target Protein 93 of 100 g Carbs 193 of 200 g Fat 77 of 80 g',
    )
    await page.tap('Energy')
    expect(page.sheet()).toContain('Burn is a first estimate, ±270 3 of 7 days , 1 of 4 weigh-ins')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is put together by week and by month, the newest first', async ({ page, threeDays }) => {
    await threeDays('saturday')
    await page.open('/progress')
    await page.tap('Over time')
    expect(page.sheet()).toContain('Protein meals 1.7 of 4 This week 600 kcal over')
    const weeks = 'Week of 19 Dec 1,500 kcal 90 g 100 g 50 g Week of 26 Dec 2,300 kcal 95 g 240 g 90 g'
    expect(page.sheet(), 'from the first day that was logged').toContain(`Week kcal Protein Carbs Fat ${weeks}`)
    const newest = 'Week of 26 Dec 2 of 2 days logged 2,300 kcal Week of 19 Dec 1 of 7 days logged 1,500 kcal'
    expect(page.sheet().endsWith(newest)).toBe(true)
    await page.tap('Months')
    expect(page.sheet()).toContain('December 2026 3 of 27 days logged 2,033 kcal')
    await page.tap('Protein meals')
    expect(page.sheet(), 'for 70 kg').toContain('Meals with at least 28 g of protein, about 0.4 g per kg')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says nothing of a week that has only begun', async ({ page, threeDays }) => {
    await threeDays('sunday')
    await page.open('/progress')
    await page.tap('Over time')
    expect(page.sheet()).not.toContain('This week')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves out a day that looks unfinished, until the person says that it was all', async ({
    app,
    page,
    twoWeeks,
  }) => {
    await twoWeeks([2000, 2000, 2000, 2000, 2000, 2000, 2000, 300, 2000, 2000, 400, 2000])
    await page.open('/progress')
    expect(page.text()).toContain('Was that everything?')
    expect(page.text()).toContain('Eaten a day 2,000 kcal')
    expect(page.text(), 'but shows it').toContain('Sat 26 Dec 400 kcal')
    await page.open('/progress/checkin')
    expect(page.text()).toContain('Was that everything? Wed 23 Dec 300 kcal Yes No Sat 26 Dec 400 kcal Yes No')
    expect(page.text(), 'the check-in leaves them out too').toContain('Eaten a day 2,000 kcal')
    expect(page.text(), 'and does not say that too little was eaten').not.toContain('under the target')
    await page.tap('Wed 23 Dec, No')
    await page.tap('Sat 26 Dec, Yes')
    expect(page.text()).not.toContain('Was that everything?')
    expect(page.text(), 'ten days of 2,000 kcal and the one of 400').toContain('Eaten a day 1,850 kcal')
    const said = (await app.ask(days.list, { query: { from: '2026-12-01', to: TODAY } })).items
    expect(said.map(({ date, status }) => [date, status])).toEqual([
      ['2026-12-23', 'partial'],
      ['2026-12-26', 'complete'],
    ])
    await page.open('/progress')
    expect(page.text(), 'the same as in the check-in').toContain('Eaten a day 1,850 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('leaves a day that looks unfinished out of the week, unless it was all', async ({ app, page, eats }) => {
    vi.setSystemTime(new Date('2026-12-30T12:00:00'))
    await newcomer(app, { settings: { weekStart: 'saturday' } })
    await app.ask(targets.save, { params: { date: '2026-12-01' }, body: { targets: { energy: 2000 } } })
    await eats('2026-12-26', 'lunch', { energy: 2300 })
    await eats('2026-12-27', 'lunch', { energy: 900 })
    await eats('2026-12-28', 'lunch', { energy: 800 })
    await app.ask(days.change, { params: { date: '2026-12-28' }, body: { status: 'complete' } })
    await page.open('/progress')
    await page.tap('Over time')
    expect(page.sheet(), '300 over and 1,200 under').toContain('This week 900 kcal under')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('goes back half a year by week, also for who has a longer diary', async ({ app, page }) => {
    const id = await newcomer(app)
    await ate(id, '2026-06-28', [2400, 2000])
    await ate(id, '2026-12-20', [2100])
    await page.open('/progress')
    await page.tap('Over time')
    expect(page.sheet(), 'a Monday, 182 days ago').toMatch(/Week of 29 Jun 1 of 7 days logged 2,000 kcal$/)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stays known after a month away', async ({ app, page }) => {
    await losing(app, { days: 40, burn: 2900, kcal: 2250 })
    vi.setSystemTime(new Date('2027-01-25T12:00:00'))
    await page.open('/progress')
    await page.tap('Energy')
    expect(page.sheet(), 'though the last three weeks are empty').toContain('Burn is from your diary, ±170')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('counts the meals by the target for the protein while no weight is known', async ({ app, page, eats }) => {
    await app.ask(profile.change, { body: { settings: { onboarded: true } } })
    const day = { energy: 2000, protein: 140 }
    await app.ask(targets.save, { params: { date: '2026-12-01' }, body: { targets: day } })
    await eats('2026-12-26', 'lunch', { energy: 1000, protein: 35 })
    await eats('2026-12-26', 'dinner', { energy: 1000, protein: 34 })
    await page.open('/progress')
    expect(page.text(), 'nothing is known of the burn either').toContain('Energy Eaten a day 2,000 kcal Energy Date')
    await page.tap('Over time')
    expect(page.sheet()).toContain('Protein meals 1 of 4')
    await page.tap('Protein meals')
    expect(page.sheet()).toContain('Meals with at least 35 g of protein, a quarter of your target.')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('is shown by day, and by week when there are too many', async ({ app, page }) => {
    const id = await newcomer(app)
    await ate(id, '2025-03-24', [2000])
    await ate(id, addDays(TODAY, -8), [1900, 2300, 2300, 2300, 2300, 2300, 2300, 2300])
    await page.open('/progress')
    await page.tap('30 days')
    await page.tap(/^Everything/)
    expect(page.text(), 'the 644 days until yesterday').toContain(
      'Energy Date Eaten Daily target Week of 21 Dec 2,300 kcal Week of 14 Dec 1,900 kcal Week of 24 Mar',
    )
    await page.tap('Everything')
    await page.tap(/^3 months/)
    expect(page.text()).toContain('Mon 21 Dec 2,300 kcal Sun 20 Dec 1,900 kcal')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how much of the burn the activities were', async ({ app, page, twoWeeks }) => {
    await twoWeeks([2000, 2000, 2000])
    const { id } = (await app.ask(activities.start, { body: { date: TODAY, at: `${TODAY}T09:00:00.000Z` } })).item
    const fixes = fixesOf(3600, (t) => ({ north: 1.4 * t }))
    await finishWith(app, { id, at: `${TODAY}T10:00:00.000Z`, startedAt: `${TODAY}T09:00:00.000Z` }, fixes)
    await page.open('/progress')
    expect(page.text(), 'which add up').toContain(
      '~ 2,070 kcal Resting ~ 1,390 kcal Your activities ~ 20 kcal Rest of your day ~ 660 kcal',
    )
  })
})
