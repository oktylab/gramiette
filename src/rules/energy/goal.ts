import type { EnergyConfig } from '@/config/settings/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import type { DeficitBlock } from '@/domain/energy'
import { type GoalKind, type Pace, PACE_NAMES } from '@/domain/goals'
import { bmiOf, type Body } from './body'

// % of body weight a week. Losing: 0.5 to 1 % is the advice for athletes (ISSN 2026), and the slower half costs less lean
// mass (Garthe 2011). Gaining: faster went mostly to fat (Helms 2023).
export const PACES: Record<'lose' | 'gain', Record<Pace, number>> = {
  lose: { easy: -0.25, normal: -0.5, fast: -0.75 },
  gain: { easy: 0.1, normal: 0.15, fast: 0.25 },
}

// kg; a goal closer than this is the weight of now.
export const SAME_WEIGHT = 0.5

// kg; this close the scale shows the goal weight. A pace that lands goes on, the last of it is part of the landing.
const ON_THE_SCALE = 0.05

// Under this somebody counts as underweight (WHO).
const LEAST_BMI = 18.5

// A deficit small enough to build muscle in.
const RECOMP_PCT = -0.1

// What the person set stays as it is while the weight changes: kg a week, a day to be there, or kcal a day. With none of
// them the pace is a share of the weight.
export interface GoalState {
  kind: GoalKind
  /** % of body weight a week */
  pctPerWeek: number
  /** set by the person; with a day it is the pace that day asked for when it was set */
  kgPerWeek?: number | null
  /** until the day the person set */
  daysLeft?: number | null
  kcalPerDay?: number | null
  targetKg?: number | null
  taper?: boolean
}

export interface PaceNow {
  kgPerWeek: number
  /** the goal weight is there: hold */
  reached: boolean
  /** share of the full pace that is left close to the goal weight, 1 is all of it */
  ease: number
  block: DeficitBlock | null
  /** the person set this pace, so no limit moves it */
  isOwn: boolean
  /** set by the person in place of a pace; null once there is nothing left to do */
  kcalPerDay: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isMoving(kind: GoalKind): kind is 'lose' | 'gain' {
  return kind === 'lose' || kind === 'gain'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Which way a goal weight lies from here; a recomposition stays one while the weight goes down.
export function kindFor(nowKg: number, targetKg: number, kind: GoalKind): GoalKind {
  if (Math.abs(nowKg - targetKg) < SAME_WEIGHT) return 'maintain'
  if (targetKg > nowKg) return 'gain'
  return kind === 'recomp' ? 'recomp' : 'lose'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paceOf(kind: GoalKind, pct: number): Pace | null {
  if (!isMoving(kind)) return null
  return PACE_NAMES.find((name) => Math.abs(PACES[kind][name] - pct) < 0.001) ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function defaultPct(kind: GoalKind): number {
  if (kind === 'maintain') return 0
  return kind === 'recomp' ? RECOMP_PCT : PACES[kind].normal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Reasons not to eat below the burn, whatever the goal says.
export function deficitBlock(body: Body): DeficitBlock | null {
  if (body.lifeStage && body.lifeStage !== 'none') return 'pregnant'
  if (body.age < 18) return 'minor'
  return isUnderweight(body) ? 'underweight' : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isUnderweight(body: Pick<Body, 'heightCm' | 'weightKg'>): boolean {
  return bmiOf(body) < LEAST_BMI
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A goal weight to come down to that counts as underweight.
export function isTooLightToLose({ kind, targetKg }: Pick<GoalState, 'kind' | 'targetKg'>, heightCm: number): boolean {
  return (kind === 'lose' || kind === 'recomp') && !!targetKg && isUnderweight({ weightKg: targetKg, heightCm })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function leastHealthyKg(heightCm: number): number {
  return LEAST_BMI * (heightCm / 100) ** 2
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
  if (left <= (isOwn ? ON_THE_SCALE : 0)) return { ...pace, kgPerWeek: 0, reached: true, ease: 0, kcalPerDay: null }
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
// kg a week before any landing. Towards a day it is what is left over the time that is left; in the last week, where a few
// hundred grams of water would turn it around, and after that day it is the pace the day was set with.
function fullPace({ pctPerWeek, kgPerWeek, daysLeft, targetKg }: GoalState, weightKg: number): number {
  if (typeof kgPerWeek !== 'number') return (pctPerWeek * weightKg) / 100
  if (!daysLeft || !targetKg || daysLeft < DAYS_A_WEEK) return kgPerWeek
  return ((targetKg - weightKg) * DAYS_A_WEEK) / daysLeft
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The share of the full pace with `left` kg to go: over the last weeks it fades, so a diet lands instead of stopping.
function landing(
  left: number,
  kgPerWeek: number,
  { taperWeeks, taperLeast }: Pick<EnergyConfig, 'taperWeeks' | 'taperLeast'>,
): number {
  if (!taperWeeks) return 1
  const stretch = Math.max(taperWeeks / 4, taperWeeks * kgPerWeek)
  return left >= stretch ? 1 : Math.max(taperLeast, left / stretch)
}
