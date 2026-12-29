import { describe, expect, it } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Reading } from '@/contracts/readings'
import { addDays } from '@/domain/days'
import { type Shown, type WeightChart, weightChart } from '@/features/progress/overview/weight/weightChart'
import { energyOf, goalOf } from '../../../../builders/energy'

const TODAY = '2026-12-28'

const weighed = (daysAgo: number): Reading => ({
  id: '00000000-0000-4000-8000-000000000001',
  date: addDays(TODAY, -daysAgo),
  kind: 'weight',
  value: 70,
  note: null,
  source: 'typed',
  sourceApp: null,
})

const trendOn = (daysAgo: number): ReadyEnergy['points'][number] => ({
  date: addDays(TODAY, -daysAgo),
  scaleKg: 70,
  tissueKg: 70,
  trendKg: 70,
  trendSd: 0.5,
  sd: 0.5,
  waterKg: 0,
  burn: 2150,
  burnDoubt: 386,
  intake: null,
  tagged: false,
  low: false,
})

const wayOf = (length: number): ReadyEnergy['forecast']['days'] =>
  Array.from({ length }, (_, i) => ({ date: addDays(TODAY, i + 1), kg: 70 - i * 0.05, low: 69 - i * 0.1, high: 71 }))

// Somebody who weighed in for the first time so many days ago and wants to lose.
function chartOf(daysAgo: number, over: Partial<ReadyEnergy> = {}, days = 30, shows: Partial<Shown> = {}): WeightChart {
  const energy = energyOf({
    points: [trendOn(daysAgo), trendOn(0)],
    forecast: { date: null, stop: null, days: wayOf(182), asNow: null },
    ...over,
  })
  const items: [Reading, ...Reading[]] = [weighed(daysAgo), weighed(0)]
  const to = shows.to ?? TODAY
  const shown = { from: addDays(to, 1 - days), to, showsGoal: false, wantsForecast: true, ...shows }
  return weightChart({ items, energy, goal: energy.goal, today: TODAY }, shown)
}

describe('the days ahead in the weight chart', () => {
  it('are there from the first weigh-in on, while the model still learns', () => {
    const learning = { ...energyOf().advice, verdict: 'learning' as const }
    const { past, ahead } = chartOf(0, { advice: learning, burn: { ...energyOf().burn, certainty: 0 } })
    expect(past).toEqual([TODAY])
    expect(ahead?.plan).toHaveLength(28)
    expect(ahead?.plan[0]).toEqual({ date: '2026-12-29', kg: 70, low: 69, high: 71 })
  })

  it('are half of what a month shows, and a third of what is behind in a longer one', () => {
    expect(chartOf(200).ahead?.plan).toHaveLength(28)
    // 0.3 x 201 days
    expect(chartOf(200, {}, 730).ahead?.plan).toHaveLength(60)
  })

  it('are a week beside a week', () => {
    const { past, ahead } = chartOf(200, {}, 7)
    expect([past.length, ahead?.plan.length]).toEqual([7, 7])
  })

  it('end where the goal is reached', () => {
    expect(
      chartOf(200, { forecast: { date: '2027-01-07', stop: null, days: wayOf(10), asNow: null } }).ahead?.plan,
    ).toHaveLength(10)
  })

  it('stay away without a goal, without a way to go, and when they are switched off', () => {
    expect(chartOf(200, { goal: null }).ahead).toBeNull()
    expect(chartOf(200, { forecast: { date: null, stop: null, days: [], asNow: null } }).ahead).toBeNull()
    expect(chartOf(200, {}, 30, { wantsForecast: false }).ahead).toBeNull()
    expect(chartOf(200, { goal: goalOf({ targetKg: null }) }).ahead?.plan).toHaveLength(28)
  })

  it('show where it leads from the first day on, however short what is behind', () => {
    const { past, ahead } = chartOf(0, {}, 1)
    expect([past.length, ahead?.plan.length]).toEqual([1, 28])
  })

  it('go all the way to the goal when that is what is shown', () => {
    const forecast = { date: '2027-06-28', stop: null, days: wayOf(182), asNow: null }
    expect(chartOf(200, { forecast }, 28, { showsGoal: true }).ahead?.plan).toHaveLength(182)
    // it never comes: as far as any other stretch
    const never = { ...forecast, date: null }
    expect(chartOf(200, { forecast: never }, 28, { showsGoal: true }).ahead?.plan).toHaveLength(28)
  })

  it('stand beside the days of now, which may end sooner', () => {
    const asNow = { date: '2026-12-30', days: wayOf(2).map(({ date, kg }) => ({ date, kg: kg - 1 })) }
    const forecast = { date: null, stop: null, days: wayOf(182), asNow }
    expect(chartOf(200, { forecast }, 7).ahead?.asNow).toEqual([69, 68.95, null, null, null, null, null])
  })

  it('are none after a stretch that is over', () => {
    const { past, ahead } = chartOf(200, {}, 30, { to: '2026-12-01' })
    expect([past[0], past.at(-1), ahead]).toEqual(['2026-11-02', '2026-12-01', null])
  })
})
