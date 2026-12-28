import type { EnergyConfig } from '@/config/settings/energy'
import { kcalPerKg } from './burn'
import type { ModelDay, ModelPoint, ModelResult } from './model'
import { mean, square } from '@/domain/numbers'

export interface Past {
  days: ModelDay[]
  /** as each evening left them, without what came later */
  points: ModelPoint[]
  /** stands in for a day without a log */
  usual: (day: number) => number | null
  startKg: number
  startFatKg: number
  cfg: EnergyConfig
}

type Recent = Pick<ModelResult, 'kgPerWeek' | 'kgPerWeekSd' | 'scaleKgPerWeek' | 'basis'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How fast someone changes now, over the last weeks, and how much that rests on.
export function recentChange(past: Past): Recent {
  const recent = past.days.slice(-past.cfg.window)
  const weights = recent.flatMap(({ weightKg }, x) => (weightKg === undefined ? [] : [{ x, y: weightKg }]))
  const logged = recent.flatMap(({ intake }) => (intake === undefined ? [] : [intake]))
  return {
    ...tissueChange(past),
    scaleKgPerWeek: scaleChange(weights),
    basis: {
      days: recent.length,
      loggedDays: logged.length,
      weighIns: weights.length,
      waists: recent.filter(({ waistCm }) => waistCm !== undefined).length,
      meanIntake: logged.length ? Math.round(mean(logged)) : null,
    },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Tissue moves by what went in against what was burned. The latest burn is the best informed one, so it judges all days.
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
  if (known.length < 5 || !last || last.tissueKg === null) return { kgPerWeek: null, kgPerWeekSd: 0 }
  const balance = mean(known) - last.burn
  const perKg = kcalPerKg(startFatKg + 0.8 * (last.tissueKg - startKg), balance > 0, cfg)
  return { kgPerWeek: (7 * balance) / perKg, kgPerWeekSd: (7 * last.burnSd) / perKg }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function scaleChange(weights: { x: number; y: number }[]): number | null {
  const [first] = weights
  const last = weights.at(-1)
  if (!first || !last || weights.length < 3 || last.x - first.x < 6) return null
  return slope(weights) * 7
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The straight line with the least squares, per day.
function slope(points: { x: number; y: number }[]): number {
  const middle = mean(points.map(({ x }) => x))
  const height = mean(points.map(({ y }) => y))
  const width = points.reduce((sum, { x }) => sum + square(x - middle), 0)
  return width ? points.reduce((sum, { x, y }) => sum + (x - middle) * (y - height), 0) / width : 0
}
