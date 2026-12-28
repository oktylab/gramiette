import type { EnergyConfig } from '@/config/settings/energy'
import type { FirstGuess } from './burn'
import { at, doubtOf, type Estimate, lookBack } from './kalman'
import { hundredths, square } from '@/domain/numbers'
import { recentChange } from './recent'
import { scaleTrend, type TrendPoint, trendPerWeek } from './trend'
import { burnOn, type Evening, SLOW_WATER, type Start, startOf, usualIntake, walkDays, WITHOUT_WAIST } from './walk'

export interface ModelDay {
  date: string
  /** kcal, only when the day was logged to the end or was a fast */
  intake?: number
  fast?: boolean
  weightKg?: number
  /** something that day moves the scale without moving fat: salt, travel, a period */
  tagged?: boolean
  /** looks half logged, and nobody has said yet: it counts, with the doubt of a day without a log */
  low?: boolean
  /** "my life changed that day": the burn may be another one from here */
  lifeChange?: boolean
  /** in the weeks after creatine was started or stopped */
  creatine?: boolean
  waistCm?: number
}

export interface ModelPoint {
  date: string
  scaleKg: number | null
  /** the weight without the swings of the water, null before the first weigh-in */
  tissueKg: number | null
  tissueSd: number
  /** the scale without its daily swings: what a person calls their weight */
  trendKg: number | null
  trendSd: number
  waterKg: number
  /** kcal a day */
  burn: number
  burnSd: number
}

export interface ModelResult {
  points: ModelPoint[]
  burn: number
  burnSd: number
  /** the food that holds the weight of today for good: a little over the burn while eating less, which lowers it */
  maintenance: number
  /** 0 to 1: how much of the doubt of the first guess the person's own data has removed */
  certainty: number
  tissueKg: number | null
  trendKg: number | null
  trendKgPerWeek: number | null
  /** above (+) or below (-) that of the first day */
  waterKg: number
  /** the part that builds up over weeks, and that the food does not explain: what can hide a loss */
  hiddenKg: number
  hiddenSd: number
  /** only then is it worth telling: without a tape the scale alone hardly ever settles it */
  hiddenSure: boolean
  waterSd: number
  /** of the tissue, over the last weeks */
  kgPerWeek: number | null
  kgPerWeekSd: number
  /** of the plain scale, over the same time */
  scaleKgPerWeek: number | null
  /** what it rests on, over the same time */
  basis: { days: number; loggedDays: number; weighIns: number; waists: number; meanIntake: number | null }
}

export interface ModelInput {
  /** one after the other, oldest first; what was not measured is absent */
  days: ModelDay[]
  guess: Pick<FirstGuess, 'kcal' | 'sd'>
  /** of the body weight, 0 to 1: it decides how much energy a kg holds */
  fatShare: number
  cfg: EnergyConfig
}

// The doubt that is left at 95 %, one-sided.
const SURE = 1.64

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a person really burns, worked out from what they ate and how their body changed. No smoothed mean: a Kalman filter
// that keeps a few things at once, each with how sure it is, and moves them only as far as the day allows. A week
// of flat weight with little food is explained by water first, and the doubt grows instead of the burn being cut. A waist
// sees tissue but not that water, which is what settles the question.
export function runModel({ days, guess, fatShare, cfg }: ModelInput): ModelResult {
  const kg = days.find(({ weightKg }) => weightKg !== undefined)?.weightKg ?? 0
  const start = { kg, fatKg: kg * fatShare, guess, cfg }
  const evenings = walkDays(days, start)
  const trend = scaleTrend(days, cfg)
  const points = pointsOf(days, evenings, trend, start)
  const { burn, burnSd, tissueKg, waterKg } = points.at(-1) ?? unknown(start)
  const followed = evenings.at(-1)?.shift.burn ?? 0
  // the best line known today, whether the chart shows it or the one of each day
  const bestTrend = cfg.smoothPast ? trend : scaleTrend(days, { ...cfg, smoothPast: true })
  return {
    // the chart only: every number here comes from the evenings, which never saw the future
    points: cfg.smoothPast ? seenAgain(points, evenings, start) : points,
    burn: Math.round(burn),
    burnSd: Math.round(burnSd),
    // the food at which eating and burning meet once the burn has followed all the way
    maintenance: Math.round((burn - followed - cfg.intakeFollow * guess.kcal) / (1 - cfg.intakeFollow)),
    certainty: hundredths(Math.max(0, 1 - square(burnSd / guess.sd))),
    tissueKg,
    trendKg: trend.at(-1)?.kg ?? null,
    trendKgPerWeek: trendPerWeek(bestTrend, cfg.window),
    waterKg,
    ...hiddenWater(evenings.at(-1)?.known ?? startOf(start), evenings.length > 0),
    ...recentChange({ days, points, usual: usualIntake(days), startKg: kg, startFatKg: start.fatKg, cfg }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function hiddenWater(
  today: Estimate,
  weighed: boolean,
): Pick<ModelResult, 'hiddenKg' | 'hiddenSd' | 'hiddenSure' | 'waterSd'> {
  const [, , , hiddenKg = 0] = today.mean
  const hiddenSd = weighed ? doubtOf(today, SLOW_WATER) : 0
  return {
    hiddenKg,
    hiddenSd,
    hiddenSure: hiddenKg > 0.3 && hiddenKg > SURE * hiddenSd,
    // of both waters together
    waterSd: Math.sqrt(Math.max(0, at(today.cov, 2, 2) + at(today.cov, 3, 3) + 2 * at(today.cov, 2, 3))),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Before the first weigh-in there is only the guess.
function pointsOf(days: ModelDay[], evenings: Evening[], trend: (TrendPoint | null)[], start: Start): ModelPoint[] {
  const unseen = days.length - evenings.length
  return days.map(({ date, weightKg }, i) => {
    const evening = evenings[i - unseen]
    const line = trend[i]
    return {
      date,
      scaleKg: weightKg ?? null,
      trendKg: line?.kg ?? null,
      trendSd: line?.sd ?? 0,
      ...(evening ? seen(evening.known, evening, start) : unknown(start)),
    }
  })
}

type Seen = Pick<ModelPoint, 'tissueKg' | 'tissueSd' | 'waterKg' | 'burn' | 'burnSd'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unknown({ guess }: Start): Seen {
  return { tissueKg: null, tissueSd: 0, waterKg: 0, burn: guess.kcal, burnSd: guess.sd }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function seen(estimate: Estimate, { shift, waterKg }: Evening, start: Start): Seen {
  const [tissue = 0, , fast = 0, slow = 0] = estimate.mean
  return {
    tissueKg: tissue,
    tissueSd: doubtOf(estimate, [1]),
    waterKg: fast + slow + waterKg,
    burn: burnOn(estimate, shift, start),
    burnSd: doubtOf(estimate, [start.cfg.burnPerKg, 1]),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Every past day with what came after it.
function seenAgain(points: ModelPoint[], evenings: Evening[], start: Start): ModelPoint[] {
  const unseen = points.length - evenings.length
  const estimates = lookBack(evenings, WITHOUT_WAIST)
  return points.map((point, i) => {
    const evening = evenings[i - unseen]
    const estimate = estimates[i - unseen]
    return evening && estimate ? { ...point, ...seen(estimate, evening, start) } : point
  })
}
