import { OWN_PACE } from '@/config/goals'
import { addDays, DAYS_A_WEEK, daysBetween } from '@/domain/days'
import { type GoalKind, NO_OWN_PACE, type OwnPace, type Pace, type PaceChoice } from '@/domain/goals'
import { hundredths } from '@/domain/numbers'
import { kgToLb, lbToKg, type UnitSystem } from '@/domain/units'
import { type Course, FIVE_YEARS, forecast } from './forecast'
import { defaultPct, type GoalState, hasOwnPace, isMoving, paceNow, paceOf, PACES } from './goal'
import { paceOn, planFor } from './plan'

const LEAST_KG = 0.01

export interface SavedGoal extends Partial<OwnPace> {
  kind: GoalKind
  pctPerWeek: number
  targetKg: number | null
  taper: boolean
  pace?: PaceChoice | null
}

export type Way = Omit<Course, 'eats'>

export type OwnPaceProblem =
  | { field: 'kgPerWeek'; side: 'least' | 'most'; nearest: number }
  | { field: 'reachOn'; side: 'least'; nearest: string }
  | { field: 'kcalPerDay'; side: 'least' | 'most'; nearest: number }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function asSaved({ kind, pctPerWeek, targetKg, taper, pace, ...rest }: SavedGoal): SavedGoal {
  return { kind, pctPerWeek, targetKg, taper, ...(pace && { pace }), ...ownOf(rest) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goalWith(
  pace: Pace,
  { kind, targetKg }: Pick<SavedGoal, 'kind' | 'targetKg'>,
  weightKg: number,
  unitSystem: UnitSystem,
): SavedGoal {
  if (!isMoving(kind)) return { kind, pctPerWeek: defaultPct(kind), targetKg, taper: true }
  const pctPerWeek = PACES[kind][pace]
  return { kind, pctPerWeek, targetKg, taper: true, pace, ...inKilos((pctPerWeek * weightKg) / 100, unitSystem) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inKilos(kg: number, unitSystem: UnitSystem): OwnPace {
  return { ...NO_OWN_PACE, kgPerWeek: unitSystem === 'imperial' ? lbToKg(hundredths(kgToLb(kg))) : hundredths(kg) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayToChange(goal: SavedGoal, shownKgPerWeek: number, unitSystem: UnitSystem): OwnPace {
  return ownOf(goal) ?? inKilos(shownKgPerWeek, unitSystem)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function choiceOf(goal: SavedGoal): PaceChoice {
  return goal.pace ?? (hasOwnPace(goal) ? null : paceOf(goal.kind, goal.pctPerWeek)) ?? 'custom'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goalOn({ reachOn, ...goal }: SavedGoal, today: string): GoalState {
  return { ...goal, daysLeft: reachOn ? daysBetween(today, reachOn) : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paceTowards(reachOn: string, leftKg: number, today: string): OwnPace {
  const days = Math.max(1, daysBetween(today, reachOn))
  return { kgPerWeek: (leftKg * DAYS_A_WEEK) / days, reachOn, kcalPerDay: null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paceAgain(own: OwnPace, leftKg: number | null, today: string): OwnPace {
  if (!own.reachOn) return own
  return leftKg ? paceTowards(own.reachOn, leftKg, today) : { ...own, reachOn: null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ownOf(goal: Partial<OwnPace>): OwnPace | null {
  const { kgPerWeek = null, reachOn = null, kcalPerDay = null } = goal
  return hasOwnPace(goal) ? { kgPerWeek, reachOn, kcalPerDay } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isSameOwnPace(one: OwnPace | null, other: OwnPace | null): boolean {
  return one?.kgPerWeek === other?.kgPerWeek && one?.reachOn === other?.reachOn && one?.kcalPerDay === other?.kcalPerDay
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ownPaceProblem(own: OwnPace, way: Way, today: string): OwnPaceProblem | null {
  const { kgPerWeek, reachOn, kcalPerDay } = own
  if (kcalPerDay !== null) return kcalProblem(kcalPerDay, way)
  if (kgPerWeek === null) return null
  if (reachOn) return dayProblem(reachOn, way, today)
  const pace = Math.abs(kgPerWeek)
  if (pace < LEAST_KG) return { field: 'kgPerWeek', side: 'least', nearest: LEAST_KG }
  const most = mostKgPerWeek(way)
  return pace > most ? { field: 'kgPerWeek', side: 'most', nearest: most } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kcalProblem(kcal: number, { goal, maintenance, cfg }: Way): OwnPaceProblem | null {
  const least = goal.kind === 'gain' ? Math.floor(maintenance / 10) * 10 + 10 : cfg.leastKcal
  const most = goal.kind === 'lose' ? Math.ceil(maintenance / 10) * 10 - 10 : OWN_PACE.mostKcal
  if (kcal < least) return { field: 'kcalPerDay', side: 'least', nearest: least }
  return kcal > most ? { field: 'kcalPerDay', side: 'most', nearest: most } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dayProblem(reachOn: string, way: Way, today: string): OwnPaceProblem | null {
  if (arrives(way, daysBetween(today, reachOn), today)) return null
  const days = earliestDays(way, today)
  return days === null ? null : { field: 'reachOn', side: 'least', nearest: addDays(today, days) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mostKgPerWeek({ goal, body, maintenance, cfg }: Way): number {
  if (goal.kind === 'gain') return OWN_PACE.mostKgPerWeek
  const fastest = -paceOn(cfg.leastKcal, maintenance, body, cfg)
  return Math.max(0, Math.floor(fastest * 100) / 100)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function earliestDays(way: Way, today: string): number | null {
  const left = Math.abs((way.goal.targetKg ?? way.body.weightKg) - way.body.weightKg)
  let tooSoon = Math.floor((left * DAYS_A_WEEK) / Math.max(LEAST_KG, mostKgPerWeek(way))) - 1
  let inTime = FIVE_YEARS - 1
  if (!arrives(way, inTime, today)) return null
  while (inTime - tooSoon > 1) {
    const middle = Math.floor((tooSoon + inTime) / 2)
    if (arrives(way, middle, today)) inTime = middle
    else tooSoon = middle
  }
  return inTime
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function arrives(way: Way, days: number, today: string): boolean {
  if (days < 1) return false
  const { body, maintenance, cfg } = way
  const left = (way.goal.targetKg ?? body.weightKg) - body.weightKg
  const { kgPerWeek } = paceTowards(addDays(today, days), left, today)
  if (Math.abs(kgPerWeek ?? 0) > mostKgPerWeek(way)) return false
  const goal: GoalState = { ...way.goal, kgPerWeek, daysLeft: days, kcalPerDay: null }
  const plan = planFor(maintenance, paceNow(goal, body, cfg), body, cfg)
  const { daysToGoal } = forecast({ ...way, goal, eats: plan.kcal })
  return daysToGoal !== null && daysToGoal <= days
}
