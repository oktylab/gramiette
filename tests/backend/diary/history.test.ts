import { describe, expect } from 'vitest'
import { type History, history } from '@/shared/schemas/diary/history'
import { diaryEntries } from '@/shared/schemas/diary/diaryEntries'
import { rings } from '@/shared/schemas/diary/rings'
import { readings } from '@/shared/schemas/body/readings'
import { targets } from '@/shared/schemas/energy/targets'
import type { NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import { profile } from '@/shared/schemas/profile/profile'
import { it as base } from '../../plugins/it'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend('between', ({ app }) => (from: string, to: string): Promise<History> => {
    return app.ask(history.get, { query: { from, to } })
  })
  .extend(
    'ate',
    ({ app }) =>
      async (date: string, mealSlot: string, nutrients: NutrientMap, more: object = {}): Promise<void> => {
        const custom = { name: 'Plate', nutrients }
        await app.ask(diaryEntries.add, { body: { date, mealSlot, custom, amount: 1, unit: 'serving', ...more } })
      },
  )
  .extend('week', async ({ app, ate }) => {
    const save = (date: string, own: NutrientMap): Promise<unknown> =>
      app.ask(targets.save, { params: { date }, body: { targets: own } })
    await save('2026-03-03', { energy: 1900, protein: 110, sugars: 50 })
    await save('2026-03-05', { energy: 2100, protein: 125 })
    await ate('2026-03-03', 'breakfast', { energy: 450, protein: 20 })
    await ate('2026-03-03', 'dinner', { energy: 900, protein: 48 })
    await ate('2026-03-04', 'lunch', { energy: 1700, protein: 90, carbohydrate: 165, fat: 63 })
    await ate('2026-03-05', 'lunch', { energy: 800, protein: 35 })
    await ate('2026-03-05', 'snacks', { protein: 12 })
    return ['2026-03-02', '2026-03-08'] as const
  })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('the days that are past', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are there one by one, with what was eaten against the targets of then', async ({ app, week, between }) => {
    const { days } = await between(week[0], '2026-03-05')
    expect(days).toMatchObject([
      { date: '2026-03-02', logged: false, meals: 0, targets: { energy: 1900, protein: 110 } },
      { date: '2026-03-03', logged: true, meals: 2, incomplete: false, food: { energy: 1350, protein: 68 } },
      { date: '2026-03-04', logged: true, meals: 1, incomplete: false, food: { energy: 1700 } },
      {
        date: '2026-03-05',
        logged: true,
        meals: 2,
        incomplete: true,
        food: { energy: 800, protein: 47 },
        targets: { energy: 2100 },
      },
    ])
    expect(days.map(({ partial }) => partial.includes('energy'))).toEqual([false, false, false, true])
    const year = await between('2025-04-01', '2026-03-31')
    expect(year.days).toHaveLength(365)
    expect(
      year.days.filter(({ date }) => date >= week[0] && date <= '2026-03-05'),
      'a year says the same',
    ).toEqual(days)

    const { items } = await app.ask(rings.list, { query: { from: week[0], to: '2026-03-05' } })
    const early = { energy: 1900, protein: 110 }
    expect(items, 'the rings have the four that are drawn').toEqual([
      { date: '2026-03-02', logged: false, values: {}, partial: [], targets: early },
      { date: '2026-03-03', logged: true, values: { energy: 1350, protein: 68 }, partial: [], targets: early },
      {
        date: '2026-03-04',
        logged: true,
        values: { energy: 1700, protein: 90, carbohydrate: 165, fat: 63 },
        partial: [],
        targets: early,
      },
      {
        date: '2026-03-05',
        logged: true,
        values: { energy: 800, protein: 47 },
        partial: ['energy'],
        targets: { energy: 2100, protein: 125 },
      },
    ])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('make a streak, and a mean of the days that were logged by week and month', async ({ app, week, between }) => {
    const { consistency } = await between(week[0], '2026-03-05')
    expect(consistency).toMatchObject({ days: 4, loggedDays: 3, share: 0.75, incompleteDays: 1, currentStreak: 3 })
    expect(consistency.averageMealsPerLoggedDay).toBeCloseTo(5 / 3)
    const streakUntil = async (day: string): Promise<number> => (await between(week[0], day)).consistency.currentStreak
    expect(await streakUntil('2026-03-06'), 'the last day is still open').toBe(3)
    expect(await streakUntil('2026-03-07')).toBe(0)

    const { weeks, months } = await between(...week)
    expect(weeks).toMatchObject([{ period: '2026-03-02', days: 7, loggedDays: 3, incompleteDays: 1 }])
    expect(months).toMatchObject([{ period: '2026-03', days: 7, loggedDays: 3 }])
    expect(weeks[0]?.average.energy).toBeCloseTo(3850 / 3)
    await app.ask(profile.change, { body: { settings: { weekStart: 'saturday' } } })
    const theirs = (await between('2026-03-06', '2026-03-14')).weeks.map(({ period, days }) => `${period}: ${days}`)
    expect(theirs, 'a week begins on the day they say').toEqual(['2026-02-28: 1', '2026-03-07: 7', '2026-03-14: 1'])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('say of a day the protein of each meal, what was a guess, and what was drunk', async ({ app, ate, between }) => {
    const date = '2026-03-10'
    await ate(date, 'breakfast', { energy: 210, protein: 9.5 }, { estimated: true })
    await ate(date, 'breakfast', { energy: 160, protein: 14.25 })
    await ate(date, 'dinner', { energy: 640, protein: 38 })
    await ate(date, 'snacks', { energy: 95 })
    const cocoa = { name: 'Cocoa', source: 'drink', basisUnit: 'ml', nutrients: { energy: 72, protein: 6.8 } }
    await ate(date, 'drinks', {}, { custom: undefined, snapshot: cocoa, sourceKind: 'drink', amount: 250, unit: 'ml' })
    const [day] = (await between(date, date)).days
    expect(day).toMatchObject({ entries: 5, meals: 3, estimatedShare: 0.2, water: 250, food: { protein: 78.75 } })
    expect(new Set(day?.mealProtein)).toEqual(new Set([23.75, 38, 17]))
    expect(day?.partial).toContain('protein')

    await ate('2026-03-11', 'dinner', { energy: 215, water: 460, alcohol: 20 })
    const { items } = await app.ask(rings.list, { query: { from: date, to: '2026-03-11' } })
    expect(
      items.map(({ values }) => values.water),
      'a beer fills no ring of water',
    ).toEqual([250, undefined])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('begin with the first food and the first weight', async ({ app, ate }) => {
    const add = (date: string, kind: 'waist' | 'weight'): Promise<unknown> =>
      app.ask(readings.add, { body: { date, kind, value: 80 } })
    expect(await app.ask(history.start, {})).toEqual({ food: null, weight: null })
    await ate('2026-03-05', 'lunch', { energy: 800 })
    await ate('2026-03-03', 'lunch', { energy: 800 })
    await add('2026-02-20', 'waist')
    expect(await app.ask(history.start, {})).toEqual({ food: '2026-03-03', weight: null })
    await add('2026-03-04', 'weight')
    expect(await app.ask(history.start, {})).toEqual({ food: '2026-03-03', weight: '2026-03-04' })
  })
})
