import type { OwnPace } from '@/shared/schemas/energy/goals'
import { PACE } from '@/shared/config/energy/pace'
import { addDays, daysBetween } from '@/shared/utils/days'
import { paceNow } from '@/shared/calculations/energy/pace'
import { type Course, forecast } from '@/shared/calculations/energy/forecast'
import { goalOn, type GoalState, type SavedGoal } from '@/shared/calculations/energy/goal'
import { paceOn, planFor } from '@/shared/calculations/energy/plan'
import { paceTowards, typedPace } from './energyOwnPace'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type EnergyWay = Omit<Course, 'eats'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type EnergyOwnPaceProblem =
  | { field: 'kgPerWeek'; side: 'least' | 'most'; nearest: number }
  | { field: 'reachOn'; side: 'least'; nearest: string }
  | { field: 'kcalPerDay'; side: 'least' | 'most'; nearest: number }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paceProblem(goal: SavedGoal, way: Omit<EnergyWay, 'goal'>, today: string): EnergyOwnPaceProblem | null {
  const own = typedPace(goal)
  return own && ownPaceProblem(own, { ...way, goal: goalOn(goal, today) }, today)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ownPaceProblem(own: OwnPace, way: EnergyWay, today: string): EnergyOwnPaceProblem | null {
  const { kgPerWeek, reachOn, kcalPerDay } = own
  if (kcalPerDay !== null) return kcalProblem(kcalPerDay, way)
  if (kgPerWeek === null) return null
  if (reachOn) return dayProblem(reachOn, way, today)
  const pace = Math.abs(kgPerWeek)
  if (pace < PACE.own.leastKgPerWeek) return { field: 'kgPerWeek', side: 'least', nearest: PACE.own.leastKgPerWeek }
  const most = mostKgPerWeek(way)
  return pace > most ? { field: 'kgPerWeek', side: 'most', nearest: most } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kcalProblem(kcal: number, { goal, maintenance, cfg }: EnergyWay): EnergyOwnPaceProblem | null {
  const least = goal.kind === 'gain' ? Math.floor(maintenance / 10) * 10 + 10 : cfg.leastKcal
  const most = goal.kind === 'lose' ? Math.ceil(maintenance / 10) * 10 - 10 : PACE.own.mostKcal
  if (kcal < least) return { field: 'kcalPerDay', side: 'least', nearest: least }
  return kcal > most ? { field: 'kcalPerDay', side: 'most', nearest: most } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dayProblem(reachOn: string, way: EnergyWay, today: string): EnergyOwnPaceProblem | null {
  if (arrives(way, daysBetween(today, reachOn), today)) return null
  const days = earliestDays(way, today)
  return days === null ? null : { field: 'reachOn', side: 'least', nearest: addDays(today, days) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mostKgPerWeek({ goal, body, maintenance, cfg }: EnergyWay): number {
  if (goal.kind === 'gain') return PACE.own.mostKgPerWeek
  const fastest = -paceOn(cfg.leastKcal, maintenance, body, cfg)
  return Math.max(0, Math.floor(fastest * 100) / 100)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function earliestDays(way: EnergyWay, today: string): number | null {
  const left = Math.abs((way.goal.targetKg ?? way.body.weightKg) - way.body.weightKg)
  let tooSoon = Math.floor((left * 7) / Math.max(PACE.own.leastKgPerWeek, mostKgPerWeek(way))) - 1
  let inTime = PACE.daysAhead - 1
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
function arrives(way: EnergyWay, days: number, today: string): boolean {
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
