import type { Reading } from '@/contracts/readings'
import type { ReadyEnergy } from '@/contracts/energy'
import type { Goal } from '@/contracts/goals'
import { daysBetween, eachDate } from '@/domain/days'
import { along } from '@/features/progress/along'
import { type Way, wayAhead } from '@/features/progress/wayAhead'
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

export interface Shown extends Span {
  /** up to the day the goal is reached */
  showsGoal: boolean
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
  /** what is still to come, none without a goal */
  ahead: Way['days']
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
    ahead: isUpToNow && hasTrend ? daysAhead(facts, shown, past.length) : [],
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
): Way['days'] {
  if (!energy || !goal) return []
  const { date, days } = wayAhead(energy.forecast)
  // a week shows a week ahead, but the first days show where it all leads
  const isPart = from > items[0].date
  const least = isPart ? Math.min(LEAST_AHEAD_DAYS, daysBetween(from, to) + 1) : LEAST_AHEAD_DAYS
  const some = Math.max(least, Math.round(daysBehind * AHEAD_PER_PAST_DAY))
  return showsGoal && date ? days : days.slice(0, some)
}
