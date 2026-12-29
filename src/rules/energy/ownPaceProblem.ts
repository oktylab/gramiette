import { OWN_PACE } from '@/config/goals'
import { addDays, DAYS_A_WEEK, daysBetween } from '@/domain/days'
import type { OwnPace } from '@/domain/goals'
import { type Course, FIVE_YEARS, forecast } from './forecast'
import { type GoalState, paceNow } from './goal'
import { paceOn, planFor } from './plan'
import { paceTowards } from './ownPace'

export type Way = Omit<Course, 'eats' | 'nextCheckIn'>

// What cannot be, and the nearest that can.
export type OwnPaceProblem =
  | { field: 'kgPerWeek'; side: 'least' | 'most'; nearest: number }
  | { field: 'reachOn'; side: 'least'; nearest: string }
  | { field: 'kcalPerDay'; side: 'least' | 'most'; nearest: number }

// kg a week, the smallest number that the field shows.
const LEAST_KG = 0.01

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Under the least food nothing goes, and a goal needs a pace in its own direction.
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
  // targets go in steps of ten: the last one below what holds the weight, and the first one above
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
// To the safe side, so that the number named is one that is taken.
export function mostKgPerWeek({ goal, body, maintenance, cfg }: Way): number {
  if (goal.kind === 'gain') return OWN_PACE.mostKgPerWeek
  const fastest = -paceOn(cfg.leastKcal, maintenance, body, cfg)
  return Math.max(0, Math.floor(fastest * 100) / 100)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The first day on which the goal weight can be there, in days from now. Found by trying, because an even pace asks for
// less food the lighter somebody gets. Null when it cannot be reached at all.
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
