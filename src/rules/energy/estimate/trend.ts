import type { EnergyConfig } from '@/config/settings/energy'
import { square } from '@/domain/numbers'
import { at, type Estimate, lookBack, observe, predict, type Step } from './kalman'
import type { ModelDay } from './model'

const SPEED = 0.08

const SPEED_DRIFT = 0.004

const A_DAY = [
  [1, 1],
  [0, 1],
]

export interface TrendPoint {
  kg: number
  sd: number
}

type Weighed = Pick<ModelDay, 'weightKg' | 'tagged'>

type Trust = Pick<EnergyConfig, 'fastWater' | 'scaleError' | 'taggedError' | 'trendFollow' | 'smoothPast'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function trendPerWeek(trend: (TrendPoint | null)[], window: number): number | null {
  const known = trend.filter((point) => point !== null)
  const span = Math.min(window, known.length - 1)
  const last = known.at(-1)
  const first = known.at(-1 - span)
  if (span < 6 || !first || !last) return null
  return ((last.kg - first.kg) / span) * 7
}
