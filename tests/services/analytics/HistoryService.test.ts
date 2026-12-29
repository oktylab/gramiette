import { describe, expect } from 'vitest'
import { diaryEntries } from '@/contracts/diaryEntries'
import { type History, history } from '@/contracts/history'
import { profile } from '@/contracts/profile'
import { readings } from '@/contracts/readings'
import { targets } from '@/contracts/targets'
import type { NutrientMap } from '@/domain/nutrients'
import { it as base } from '../../plugins/it'

/** `between(from, to)`: the history of those days; `ate(date, mealSlot, nutrients)`: adds that to a meal */
const it = base
  .extend('between', ({ app }) => (from: string, to: string): Promise<History> => {
    return app.ask(history.get, { query: { from, to } })
  })
  .extend('ate', ({ app }) => async (date: string, mealSlot: string, nutrients: NutrientMap): Promise<void> => {
    const custom = { name: 'Plate', nutrients }
    await app.ask(diaryEntries.add, { body: { date, mealSlot, custom, amount: 1, unit: 'serving' } })
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('start', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('knows the first day of food and of the scale, and that there is none yet', async ({ app, ate }) => {
    expect(await app.ask(history.start, {})).toEqual({ food: null, weight: null })
    await ate('2026-03-05', 'lunch', { energy: 800 })
    await ate('2026-03-03', 'lunch', { energy: 800 })
    await app.ask(readings.save, { body: { date: '2026-02-20', kind: 'waist', value: 90 } })
    expect(await app.ask(history.start, {})).toEqual({ food: '2026-03-03', weight: null })
    await app.ask(readings.save, { body: { date: '2026-03-04', kind: 'weight', value: 80 } })
    expect(await app.ask(history.start, {})).toEqual({ food: '2026-03-03', weight: '2026-03-04' })
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, of a week with a Tuesday, a Wednesday and a Thursday in it', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Monday is the 2nd. The snack of Thursday does not say what energy it has, so 800 kcal is the least that day can be.
  it.beforeEach(async ({ app, ate }) => {
    await app.ask(targets.save, { body: { effectiveFrom: '2026-03-01', targets: { energy: 1900, protein: 110 } } })
    await ate('2026-03-03', 'breakfast', { energy: 450, protein: 20 })
    await ate('2026-03-03', 'dinner', { energy: 900, protein: 48 })
    await ate('2026-03-04', 'lunch', { energy: 1700, protein: 90 })
    await ate('2026-03-05', 'lunch', { energy: 800, protein: 35 })
    await ate('2026-03-05', 'snacks', { protein: 12 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has each day in turn, also the one with nothing on it', async ({ between }) => {
    const { days } = await between('2026-03-02', '2026-03-05')
    expect(days).toMatchObject([
      { date: '2026-03-02', logged: false, meals: 0 },
      { date: '2026-03-03', logged: true, meals: 2, incomplete: false, food: { energy: 1350, protein: 68 } },
      { date: '2026-03-04', logged: true, meals: 1, incomplete: false, food: { energy: 1700 } },
      { date: '2026-03-05', logged: true, meals: 2, incomplete: true, food: { energy: 800, protein: 47 } },
    ])
    expect(days.map(({ partial }) => partial.includes('energy'))).toEqual([false, false, false, true])
    for (const day of days) expect(day.targets).toEqual({ energy: 1900, protein: 110 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how regular it was', async ({ between }) => {
    const { consistency } = await between('2026-03-02', '2026-03-05')
    expect(consistency).toMatchObject({ days: 4, loggedDays: 3, share: 0.75, incompleteDays: 1, currentStreak: 3 })
    expect(consistency.averageMealsPerLoggedDay).toBeCloseTo(5 / 3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('keeps the streak while the last day is still open, and ends it a day later', async ({ between }) => {
    const streakUntil = async (day: string): Promise<number> =>
      (await between('2026-03-02', day)).consistency.currentStreak
    expect(await streakUntil('2026-03-06')).toBe(3)
    expect(await streakUntil('2026-03-07')).toBe(0)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has a mean of the days that were logged, by week and by month', async ({ between }) => {
    const { weeks, months } = await between('2026-03-02', '2026-03-08')
    expect(weeks).toMatchObject([{ period: '2026-03-02', days: 7, loggedDays: 3, incompleteDays: 1 }])
    expect(months).toMatchObject([{ period: '2026-03', days: 7, loggedDays: 3 }])
    // 1350 + 1700 + 800
    expect(weeks[0]?.average.energy).toBeCloseTo(3850 / 3)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begins its weeks on the day they do', async ({ app, between }) => {
    await app.ask(profile.change, { body: { settings: { weekStart: 'saturday' } } })
    // from a Friday to the Saturday of the week after
    const { weeks } = await between('2026-03-06', '2026-03-14')
    expect(weeks.map(({ period, days }) => `${period}: ${days}`)).toEqual([
      '2026-02-28: 1',
      '2026-03-07: 7',
      '2026-03-14: 1',
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says the same of a day in a whole year as in a week', async ({ between }) => {
    const year = await between('2025-04-01', '2026-03-31')
    const { days } = await between('2026-03-02', '2026-03-08')
    expect(year.days).toHaveLength(365)
    expect(year.days.filter(({ date }) => date >= '2026-03-02' && date <= '2026-03-08')).toEqual(days)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get, of a day', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('has the protein of each meal that states some, drinks as well', async ({ between, ate }) => {
    await ate('2026-03-10', 'breakfast', { energy: 210, protein: 9.5 })
    await ate('2026-03-10', 'breakfast', { energy: 160, protein: 14.25 })
    await ate('2026-03-10', 'dinner', { energy: 640, protein: 38 })
    await ate('2026-03-10', 'drinks', { energy: 180, protein: 17 })
    await ate('2026-03-10', 'snacks', { energy: 95 })
    const [day] = (await between('2026-03-10', '2026-03-10')).days
    expect(new Set(day?.mealProtein)).toEqual(new Set([23.75, 38, 17]))
    expect(day?.food.protein).toBe(78.75)
    expect(day?.partial).toContain('protein')
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('says how much of a day was a guess, and how much was drunk', async ({ app, between }) => {
    const day = { date: '2026-03-10', unit: 'serving' } as const
    const plate = { name: 'Plate', nutrients: { energy: 600 } }
    for (const estimated of [true, false, false, false])
      await app.ask(diaryEntries.add, { body: { ...day, mealSlot: 'lunch', custom: plate, amount: 1, estimated } })
    const glass = { name: 'Water', source: 'drink', basisUnit: 'ml', nutrients: { energy: 0 } } as const
    await app.ask(diaryEntries.add, {
      body: { ...day, mealSlot: 'drinks', snapshot: glass, sourceKind: 'drink', amount: 250, unit: 'ml' },
    })
    const { days } = await between('2026-03-10', '2026-03-10')
    // one entry of five
    expect(days).toMatchObject([{ entries: 5, meals: 1, estimatedShare: 0.2, water: 250 }])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('get', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['backwards', '2026-03-08', '2026-03-02'],
    ['over seven years', '2019-01-01', '2026-01-01'],
  ] as const)('is not told %s', async ([, from, to], { app }) => {
    expect(await app.refusal(history.get, { query: { from, to } })).toBe('invalid_range')
  })
})
