import { ESTIMATE } from '@/backend/config/energy/estimate'
import type { EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { hundredths, mean, square } from '@/shared/utils/numbers'
import { kcalPerKg } from '@/shared/calculations/body/composition'
import type { FirstGuess } from '@/shared/calculations/energy/firstGuess'
import { at, doubtOf, type Estimate, lookBack } from './kalman'
import { scaleTrend, trendPerWeek, type TrendPoint } from './trend'
import { burnOn, type Evening, type Start, startOf, usualIntake, walkDays } from './walk'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ModelDay {
  date: string
  intake?: number
  fast?: boolean
  weightKg?: number
  tagged?: boolean
  low?: boolean
  lifeChange?: boolean
  waistCm?: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ModelPoint {
  date: string
  scaleKg: number | null
  tissueKg: number | null
  tissueSd: number
  trendKg: number | null
  trendSd: number
  waterKg: number
  burn: number
  burnSd: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ModelResult {
  points: ModelPoint[]
  burn: number
  burnSd: number
  maintenance: number
  certainty: number
  tissueKg: number | null
  trendKg: number | null
  trendKgPerWeek: number | null
  waterKg: number
  hiddenKg: number
  hiddenSd: number
  hiddenSure: boolean
  waterSd: number
  kgPerWeek: number | null
  kgPerWeekSd: number
  scaleKgPerWeek: number | null
  basis: { days: number; loggedDays: number; weighIns: number; waists: number; meanIntake: number | null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ModelInput {
  days: ModelDay[]
  guess: Pick<FirstGuess, 'kcal' | 'sd'>
  fatShare: number
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Seen = Pick<ModelPoint, 'tissueKg' | 'tissueSd' | 'waterKg' | 'burn' | 'burnSd'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Past {
  days: ModelDay[]
  points: ModelPoint[]
  usual: (day: number) => number | null
  startKg: number
  startFatKg: number
  cfg: EnergyConfig
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Recent = Pick<ModelResult, 'kgPerWeek' | 'kgPerWeekSd' | 'scaleKgPerWeek' | 'basis'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function runModel({ days, guess, fatShare, cfg }: ModelInput): ModelResult {
  const kg = days.find(({ weightKg }) => weightKg !== undefined)?.weightKg ?? 0
  const start = { kg, fatKg: kg * fatShare, guess, cfg }
  const evenings = walkDays(days, start)
  const trend = scaleTrend(days, cfg)
  const points = pointsOf(days, evenings, trend, start)
  const { burn, burnSd, tissueKg, waterKg } = points.at(-1) ?? unknown(start)
  const followed = evenings.at(-1)?.shift.burn ?? 0
  const bestTrend = cfg.smoothPast ? trend : scaleTrend(days, { ...cfg, smoothPast: true })
  return {
    points: cfg.smoothPast ? seenAgain(points, evenings, start) : points,
    burn: Math.round(burn),
    burnSd: Math.round(burnSd),
    maintenance: Math.round((burn - followed - cfg.intakeFollow * guess.kcal) / (1 - cfg.intakeFollow)),
    certainty: hundredths(Math.max(0, 1 - square(burnSd / guess.sd))),
    tissueKg,
    trendKg: trend.at(-1)?.kg ?? null,
    trendKgPerWeek: trendPerWeek(bestTrend, cfg.window),
    waterKg,
    ...hiddenWater(evenings.at(-1)?.known ?? startOf(start), evenings.length > 0, cfg),
    ...recentChange({ days, points, usual: usualIntake(days), startKg: kg, startFatKg: start.fatKg, cfg }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function hiddenWater(
  today: Estimate,
  weighed: boolean,
  cfg: EnergyConfig,
): Pick<ModelResult, 'hiddenKg' | 'hiddenSd' | 'hiddenSure' | 'waterSd'> {
  const [, , , hiddenKg = 0] = today.mean
  const hiddenSd = weighed ? doubtOf(today, [0, 0, 0, 1]) : 0
  return {
    hiddenKg,
    hiddenSd,
    hiddenSure: hiddenKg > cfg.hiddenLeast && hiddenKg > cfg.hiddenSure * hiddenSd,
    waterSd: Math.sqrt(Math.max(0, at(today.cov, 2, 2) + at(today.cov, 3, 3) + 2 * at(today.cov, 2, 3))),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function seenAgain(points: ModelPoint[], evenings: Evening[], start: Start): ModelPoint[] {
  const unseen = points.length - evenings.length
  const estimates = lookBack(evenings, 4)
  return points.map((point, i) => {
    const evening = evenings[i - unseen]
    const estimate = estimates[i - unseen]
    return evening && estimate ? { ...point, ...seen(estimate, evening, start) } : point
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function recentChange(past: Past): Recent {
  const recent = past.days.slice(-past.cfg.window)
  const weights = recent.flatMap(({ weightKg }, x) => (weightKg === undefined ? [] : [{ x, y: weightKg }]))
  const logged = recent.flatMap(({ intake, low }) => (intake === undefined ? [] : [{ intake, low }]))
  const whole = logged.filter(({ low }) => !low)
  const eaten = (whole.length ? whole : logged).map(({ intake }) => intake)
  return {
    ...tissueChange(past),
    scaleKgPerWeek: scaleChange(weights),
    basis: {
      days: recent.length,
      loggedDays: logged.length,
      weighIns: weights.length,
      waists: recent.filter(({ waistCm }) => waistCm !== undefined).length,
      meanIntake: eaten.length ? mean(eaten) : null,
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tissueChange({
  days,
  points,
  usual,
  startKg,
  startFatKg,
  cfg,
}: Past): Pick<Recent, 'kgPerWeek' | 'kgPerWeekSd'> {
  const eaten = days.flatMap(({ intake }, i) => {
    const inWindow = i >= days.length - cfg.window && points[i]?.tissueKg !== null
    return inWindow ? [intake ?? usual(i)] : []
  })
  const known = eaten.filter((kcal) => kcal !== null)
  const last = points.at(-1)
  if (known.length < ESTIMATE.paceNeeds || !last || last.tissueKg === null) return { kgPerWeek: null, kgPerWeekSd: 0 }
  const balance = mean(known) - last.burn
  const perKg = kcalPerKg(startFatKg + cfg.fatOfChange * (last.tissueKg - startKg), balance > 0, cfg)
  return { kgPerWeek: (7 * balance) / perKg, kgPerWeekSd: (7 * last.burnSd) / perKg }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function scaleChange(weights: { x: number; y: number }[]): number | null {
  const [first] = weights
  const last = weights.at(-1)
  if (!first || !last || weights.length < ESTIMATE.scaleNeeds || last.x - first.x < ESTIMATE.leastSpan) return null
  return slope(weights) * 7
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function slope(points: { x: number; y: number }[]): number {
  const middle = mean(points.map(({ x }) => x))
  const height = mean(points.map(({ y }) => y))
  const width = points.reduce((sum, { x }) => sum + square(x - middle), 0)
  return width ? points.reduce((sum, { x, y }) => sum + (x - middle) * (y - height), 0) / width : 0
}
