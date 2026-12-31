import { PACE } from '@/shared/config/energy/pace'
import type { EnergyConfig } from './energyConfig'
import type { DeficitBlock } from '@/shared/enums/energy'
import { type GoalKind, type Pace, PACE_NAMES } from '@/shared/enums/goals'
import type { Body } from '@/shared/calculations/body/composition'
import { type GoalState, isMoving } from './goal'
import { deficitBlock } from './lowWeight'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface PaceNow {
  kgPerWeek: number
  reached: boolean
  ease: number
  block: DeficitBlock | null
  isOwn: boolean
  kcalPerDay: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paceOf(kind: GoalKind, pct: number): Pace | null {
  if (!isMoving(kind)) return null
  return PACE_NAMES.find((name) => Math.abs(PACE.usual[kind][name] - pct) < 0.001) ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function defaultPct(kind: GoalKind): number {
  if (kind === 'maintain') return 0
  return kind === 'recomp' ? PACE.usual.recomp : PACE.usual[kind].normal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paceNow(goal: GoalState, body: Body, cfg: Pick<EnergyConfig, 'taperWeeks' | 'taperLeast'>): PaceNow {
  const { targetKg, taper, kcalPerDay = null } = goal
  const isOwn = hasOwnPace(goal)
  const full = fullPace(goal, body.weightKg)
  const pace = { kgPerWeek: full, reached: false, ease: 1, block: null, isOwn, kcalPerDay }
  const block = full < 0 ? deficitBlock(body) : null
  if (block) return { ...pace, kgPerWeek: 0, block, kcalPerDay: null }
  if (!full || !targetKg) return pace
  const left = goal.kind === 'gain' ? targetKg - body.weightKg : body.weightKg - targetKg
  if (left <= (isOwn ? PACE.reachedKg : 0)) return { ...pace, kgPerWeek: 0, reached: true, ease: 0, kcalPerDay: null }
  const ease = taper === false || isOwn ? 1 : landing(left, Math.abs(full), cfg)
  return { ...pace, kgPerWeek: full * ease, ease }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function hasOwnPace({ kgPerWeek, kcalPerDay }: Pick<GoalState, 'kgPerWeek' | 'kcalPerDay'>): boolean {
  return typeof kgPerWeek === 'number' || typeof kcalPerDay === 'number'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fullPace({ pctPerWeek, kgPerWeek, daysLeft, targetKg }: GoalState, weightKg: number): number {
  if (typeof kgPerWeek !== 'number') return (pctPerWeek * weightKg) / 100
  if (!daysLeft || !targetKg || daysLeft < 7) return kgPerWeek
  return ((targetKg - weightKg) * 7) / daysLeft
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function landing(
  left: number,
  kgPerWeek: number,
  { taperWeeks, taperLeast }: Pick<EnergyConfig, 'taperWeeks' | 'taperLeast'>,
): number {
  if (!taperWeeks) return 1
  const stretch = Math.max(taperWeeks / 4, taperWeeks * kgPerWeek)
  return left >= stretch ? 1 : Math.max(taperLeast, left / stretch)
}
