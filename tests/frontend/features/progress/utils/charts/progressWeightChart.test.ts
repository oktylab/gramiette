import { describe, expect, it as base } from 'vitest'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { Reading } from '@/shared/schemas/body/readings'
import { addDays } from '@/shared/utils/days'
import {
  type ProgressShown,
  weightChart,
  type ProgressWeightLine,
} from '@/frontend/features/progress/utils/charts/progressWeightChart'
import { energyOf, goalOf } from '../../../../../plugins/builders/energy'
import { energyDay } from '../../../../../plugins/builders/energyDays'
import { readingOf } from '../../../../../plugins/builders/readings'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base
  .extend(
    'wayOf',
    () =>
      (length: number): ReadyEnergy['forecast']['days'] =>
        Array.from({ length }, (_, i) => ({
          date: addDays('2026-12-28', i + 1),
          kg: 70 - i * 0.05,
          low: 69 - i * 0.1,
          high: 71,
        })),
  )
  .extend(
    'chartOf',
    ({ wayOf }) =>
      (
        daysAgo: number,
        over: Partial<ReadyEnergy> = {},
        days = 30,
        shows: Partial<ProgressShown> = {},
      ): ProgressWeightLine => {
        const today = '2026-12-28'
        const first = addDays(today, -daysAgo)
        const trend = { scaleKg: 70, tissueKg: 70, trendKg: 70, trendSd: 0.5, sd: 0.5, burn: 2150, burnDoubt: 386 }
        const energy = energyOf({
          points: [first, today].map((date) => energyDay({ ...trend, date, intake: null })),
          forecast: { date: null, stop: null, days: wayOf(182), asNow: null },
          ...over,
        })
        const to = shows.to ?? today
        const shown = { from: addDays(to, 1 - days), to, hasGoal: false, ...shows }
        const items: [Reading, ...Reading[]] = [readingOf('weight', first, 70), readingOf('weight', today, 70)]
        return weightChart({ items, energy, goal: energy.goal, today }, shown)
      },
  )

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('weightChart, the days ahead', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are there from the first weigh-in on, while the model still learns', ({ chartOf }) => {
    const learning = { ...energyOf().advice, verdict: 'learning' as const }
    const { past, ahead } = chartOf(0, { advice: learning, burn: { ...energyOf().burn, certainty: 0 } })
    expect(past).toEqual(['2026-12-28'])
    expect(ahead).toHaveLength(28)
    expect(ahead[0]).toMatchObject({ date: '2026-12-29', kg: 70 })
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are half of what a month shows, and a third of what is behind in a longer one', ({ chartOf }) => {
    expect(chartOf(200).ahead).toHaveLength(28)
    expect(chartOf(200, {}, 730).ahead).toHaveLength(60)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are a week beside a week', ({ chartOf }) => {
    const { past, ahead } = chartOf(200, {}, 7)
    expect([past.length, ahead.length]).toEqual([7, 7])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('end where the goal is reached', ({ chartOf, wayOf }) => {
    expect(
      chartOf(200, { forecast: { date: '2027-01-07', stop: null, days: wayOf(10), asNow: null } }).ahead,
    ).toHaveLength(10)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('stay away without a goal, and without a way to go', ({ chartOf }) => {
    expect(chartOf(200, { goal: null }).ahead).toEqual([])
    expect(chartOf(200, { forecast: { date: null, stop: null, days: [], asNow: null } }).ahead).toEqual([])
    expect(chartOf(200, { goal: goalOf({ targetKg: null }) }).ahead).toHaveLength(28)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('show where it leads from the first day on, however short what is behind', ({ chartOf }) => {
    const { past, ahead } = chartOf(0, {}, 1)
    expect([past.length, ahead.length]).toEqual([1, 28])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('go all the way to the goal when that is what is shown', ({ chartOf, wayOf }) => {
    const forecast = { date: '2027-06-28', stop: null, days: wayOf(182), asNow: null }
    expect(chartOf(200, { forecast }, 28, { hasGoal: true }).ahead).toHaveLength(182)
    const never = { ...forecast, date: null }
    expect(chartOf(200, { forecast: never }, 28, { hasGoal: true }).ahead).toHaveLength(28)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are those of the way somebody eats now, once that is known', ({ chartOf, wayOf }) => {
    const asNow = { date: '2026-12-30', days: wayOf(2).map(({ date, kg }) => ({ date, kg: kg - 1 })) }
    const forecast = { date: null, stop: null, days: wayOf(182), asNow }
    expect(chartOf(200, { forecast }, 7).ahead.map(({ kg }) => kg)).toEqual([69, 68.95])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('are none after a stretch that is over', ({ chartOf }) => {
    const { past, ahead } = chartOf(200, {}, 30, { to: '2026-12-01' })
    expect([past[0], past.at(-1), ahead]).toEqual(['2026-11-02', '2026-12-01', []])
  })
})
