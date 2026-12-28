import type { Weight } from '@/contracts/bodyWeights'
import type { Forecast, ReadyEnergy } from '@/contracts/energy'
import type { Goal } from '@/contracts/goals'
import { addDays, daysBetween, eachDate } from '@/domain/days'
import { along } from '@/features/progress/along'
import type { WeightPeriod } from './useWeightChoices'

// The days ahead: a share of those behind, and enough of them to see where the line goes.
const AHEAD_PER_PAST_DAY = 0.3
const LEAST_AHEAD_DAYS = 28
const LEAST_GOAL_DAYS = 7

export interface WeightFacts {
  /** the oldest first */
  items: [Weight, ...Weight[]]
  energy: ReadyEnergy | null
  goal: Goal | null
  today: string
}

// In kg. The lists are in step with `past`, null for a day without a value.
export interface WeightChart {
  past: string[]
  scale: (number | null)[]
  trend: (number | null)[]
  /** the doubt of the trend */
  sd: (number | null)[]
  /** false until the facts the model needs are there */
  hasTrend: boolean
  /** the trend, or what the scale said */
  line: (number | null)[]
  /** where the plan leads, null without a goal */
  ahead: Forecast['days'] | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The day the goal began, once it says more than the days before it.
export function goalStart({ items, goal, today }: WeightFacts): string | null {
  if (!goal || daysBetween(goal.startedOn, today) < LEAST_GOAL_DAYS) return null
  return goal.startedOn > items[0].date ? goal.startedOn : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightChart(facts: WeightFacts, period: WeightPeriod, wantsForecast: boolean): WeightChart {
  const { items, energy, today } = facts
  const past = eachDate(firstDay(facts, period), today)
  const points = energy?.points ?? []
  const scale = along(past, items, (item) => item.weightKg)
  const trend = along(past, points, (point) => point.trendKg)
  const hasTrend = trend.some((kg) => kg !== null)
  return {
    past,
    scale,
    trend,
    sd: along(past, points, (point) => point.trendSd),
    hasTrend,
    line: hasTrend ? trend : scale,
    ahead: wantsForecast && hasTrend ? daysAhead(facts, past.length) : null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstDay(facts: WeightFacts, period: WeightPeriod): string {
  const { items, today } = facts
  const oldest = items[0].date
  if (period === 'all') return oldest
  const from = period === 'goal' ? goalStart(facts) : addDays(today, 1 - Number(period))
  return from && from > oldest ? from : oldest
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function daysAhead({ energy, goal }: WeightFacts, daysBehind: number): Forecast['days'] | null {
  if (!energy || !goal || !energy.forecast.days.length) return null
  return energy.forecast.days.slice(0, Math.max(LEAST_AHEAD_DAYS, Math.round(daysBehind * AHEAD_PER_PAST_DAY)))
}
