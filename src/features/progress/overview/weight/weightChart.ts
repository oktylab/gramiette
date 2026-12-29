import type { Reading } from '@/contracts/readings'
import type { Forecast, ReadyEnergy } from '@/contracts/energy'
import type { Goal } from '@/contracts/goals'
import { daysBetween, eachDate } from '@/domain/days'
import { along } from '@/features/progress/along'
import type { Span } from '@/features/progress/range/range'

// The days ahead: a share of those behind, and enough of them to see where the line goes.
const AHEAD_PER_PAST_DAY = 0.3
const LEAST_AHEAD_DAYS = 28

export interface WeightFacts {
  /** the oldest first */
  items: [Reading, ...Reading[]]
  energy: ReadyEnergy | null
  goal: Goal | null
  today: string
}

export interface Ahead {
  /** where the plan leads */
  plan: Forecast['days']
  /** the kg on the same days if every day went like the last ones; null while that is not known */
  asNow: (number | null)[] | null
}

export interface Shown extends Span {
  /** up to the day the goal is reached */
  showsGoal: boolean
  wantsForecast: boolean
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
  /** what is still to come, null without a goal */
  ahead: Ahead | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function weightChart(facts: WeightFacts, shown: Shown): WeightChart {
  const { items, energy, today } = facts
  const isUpToNow = shown.to === today
  const past = eachDate(firstDay(items[0].date, shown), shown.to)
  const points = energy?.points ?? []
  const scale = along(past, items, (item) => item.value)
  const trend = along(past, points, (point) => point.trendKg)
  const hasTrend = trend.some((kg) => kg !== null)
  return {
    past,
    scale,
    trend,
    sd: along(past, points, (point) => point.trendSd),
    hasTrend,
    line: hasTrend ? trend : scale,
    ahead: shown.wantsForecast && isUpToNow && hasTrend ? daysAhead(facts, shown, past.length) : null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Not before the first weigh-in: there is nothing to draw.
function firstDay(oldest: string, { from, to }: Span): string {
  const since = from > oldest ? from : oldest
  return since < to ? since : to
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function daysAhead(
  { items, energy, goal }: WeightFacts,
  { from, to, showsGoal }: Shown,
  daysBehind: number,
): Ahead | null {
  if (!energy || !goal || !energy.forecast.days.length) return null
  const { date, days, asNow } = energy.forecast
  // a week shows a week ahead, but the first days show where it all leads
  const isPart = from > items[0].date
  const least = isPart ? Math.min(LEAST_AHEAD_DAYS, daysBetween(from, to) + 1) : LEAST_AHEAD_DAYS
  const some = Math.max(least, Math.round(daysBehind * AHEAD_PER_PAST_DAY))
  const plan = showsGoal && date ? days : days.slice(0, some)
  return { plan, asNow: asNow && plan.map((_, i) => asNow.days[i]?.kg ?? null) }
}
