import { describe, expect, it } from 'vitest'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Reading } from '@/contracts/readings'
import { addDays } from '@/domain/days'
import { type WeightChart, weightChart } from '@/features/progress/overview/weight/weightChart'
import type { WeightPeriod } from '@/features/progress/overview/weight/useWeightChoices'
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
function chartOf(
  daysAgo: number,
  over: Partial<ReadyEnergy> = {},
  period: WeightPeriod = '30',
  wants = true,
): WeightChart {
  const energy = energyOf({
    points: [trendOn(daysAgo), trendOn(0)],
    forecast: { date: null, stop: null, days: wayOf(182) },
    ...over,
  })
  const items: [Reading, ...Reading[]] = [weighed(daysAgo), weighed(0)]
  return weightChart({ items, energy, goal: energy.goal, today: TODAY }, period, wants)
}

describe('the days ahead in the weight chart', () => {
  it('are there from the first weigh-in on, while the model still learns', () => {
    const learning = { ...energyOf().advice, verdict: 'learning' as const }
    const { past, ahead } = chartOf(0, { advice: learning, burn: { ...energyOf().burn, certainty: 0 } })
    expect(past).toEqual([TODAY])
    expect(ahead).toHaveLength(28)
    expect(ahead?.[0]).toEqual({ date: '2026-12-29', kg: 70, low: 69, high: 71 })
  })

  it('are half of what a month shows, and a third of what is behind in a longer one', () => {
    expect(chartOf(200).ahead).toHaveLength(28)
    // 0.3 x 201 days
    expect(chartOf(200, {}, 'all').ahead).toHaveLength(60)
  })

  it('end where the goal is reached', () => {
    expect(chartOf(200, { forecast: { date: '2027-01-07', stop: null, days: wayOf(10) } }).ahead).toHaveLength(10)
  })

  it('stay away without a goal, without a way to go, and when they are switched off', () => {
    expect(chartOf(200, { goal: null }).ahead).toBeNull()
    expect(chartOf(200, { forecast: { date: null, stop: null, days: [] } }).ahead).toBeNull()
    expect(chartOf(200, {}, '30', false).ahead).toBeNull()
    expect(chartOf(200, { goal: goalOf({ targetKg: null }) }).ahead).toHaveLength(28)
  })
})
