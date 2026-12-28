import type { EnergyConfig } from '@/config/settings/energy'
import { at, type Estimate, lookBack, observe, predict, type Step } from './kalman'
import type { ModelDay } from './model'
import { square } from '@/domain/numbers'

export interface TrendPoint {
  kg: number
  /** one standard deviation */
  sd: number
}

type Weighed = Pick<ModelDay, 'weightKg' | 'tagged'>
type Trust = Pick<EnergyConfig, 'fastWater' | 'scaleError' | 'taggedError' | 'trendFollow' | 'smoothPast'>

// kg a day, one sd: how fast weights move at first sight, and how much that speed changes from one day to the next.
const SPEED = 0.08
const SPEED_DRIFT = 0.004

// The two states are the level and its speed; a day adds the speed to the level.
const A_DAY = [
  [1, 1],
  [0, 1],
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The scale without its daily swings, one point a day from the first weigh-in on. It knows nothing about food or burn on
// purpose: what a person reads as "my weight" must not move because the log or the first guess is wrong.
export function scaleTrend(days: Weighed[], cfg: Trust): (TrendPoint | null)[] {
  const steps: Step[] = []
  for (const [i, day] of days.entries()) {
    const before = steps.at(-1)
    if (before) steps.push(nextStep(before.known, day, day.tagged || days[i - 1]?.tagged, cfg))
    else if (day.weightKg !== undefined) steps.push(firstStep(day.weightKg, cfg))
  }
  const seen = cfg.smoothPast ? lookBack(steps, A_DAY.length) : steps.map(({ known }) => known)
  const unweighed = days.length - steps.length
  return days.map((_, i) => {
    const estimate = seen[i - unweighed]
    if (!estimate) return null
    const [kg = 0] = estimate.mean
    return { kg, sd: Math.sqrt(Math.max(0, at(estimate.cov, 0, 0))) }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function firstStep(weightKg: number, cfg: Trust): Step {
  const start = {
    mean: [weightKg, 0],
    cov: [
      [swing(cfg), 0],
      [0, square(SPEED)],
    ],
  }
  return { motion: [], expected: start, known: start }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nextStep(before: Estimate, { weightKg }: Weighed, tagged: boolean | undefined, cfg: Trust): Step {
  const expected = predict(before, A_DAY, [0, 0], [square(cfg.trendFollow), square(SPEED_DRIFT)])
  if (weightKg === undefined) return { motion: A_DAY, expected, known: expected }
  const variance = swing(cfg) + (tagged ? square(cfg.taggedError) : 0)
  return { motion: A_DAY, expected, known: observe(expected, { of: [1, 0], value: weightKg, variance }) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function swing(cfg: Trust): number {
  return square(cfg.fastWater) + square(cfg.scaleError)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// kg a week that the line moved over the last days, null when it is too short to say.
export function trendPerWeek(trend: (TrendPoint | null)[], window: number): number | null {
  const known = trend.filter((point) => point !== null)
  const span = Math.min(window, known.length - 1)
  const last = known.at(-1)
  const first = known.at(-1 - span)
  if (span < 6 || !first || !last) return null
  return ((last.kg - first.kg) / span) * 7
}
