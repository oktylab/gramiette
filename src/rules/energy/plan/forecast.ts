import type { EnergyConfig } from '@/config/settings/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import type { DeficitBlock, PlanLimit } from '@/domain/energy'
import { type Body, composition, kcalPerKg } from '@/rules/body/composition'
import { type GoalState, hasOwnPace, paceNow } from './goal'
import { planFor } from './plan'

export const FIVE_YEARS = 365 * 5

export interface Course {
  body: Body
  goal: GoalState
  maintenance: number
  burnSd: number
  eats: number
  cfg: EnergyConfig
}

interface Habit extends Pick<Course, 'body' | 'maintenance' | 'cfg'> {
  eats: number
  targetKg: number | null
}

export interface Steady {
  days: number[]
  daysToGoal: number | null
}

interface ForecastDay {
  kg: number
  low: number
  high: number
}

export interface Forecast {
  days: ForecastDay[]
  daysToGoal: number | null
  stop: { by: DeficitBlock | PlanLimit; kg: number } | null
}

interface Tissue {
  kg: number
  fatKg: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function forecast({ body, goal, maintenance, burnSd, eats, cfg }: Course): Forecast {
  const every = cfg.checkInEvery || DAYS_A_WEEK
  const smallestStep = hasOwnPace(goal) ? 0 : cfg.smallestStep
  const now = tissueOf(body)
  const holds = (kg: number): number => heldBy(kg, { body, maintenance, cfg })
  const days = [{ kg: now.kg, low: now.kg, high: now.kg }]
  let [likely, low, high] = [now, now, now]
  let kcal = eats
  let limit: PlanLimit | null = null
  const never = (by: DeficitBlock | PlanLimit | null): Forecast => ({
    days,
    daysToGoal: null,
    stop: goal.targetKg && by ? { by, kg: likely.kg } : null,
  })
  for (let day = 0; day < FIVE_YEARS; day++) {
    const then = day === 0 ? body : bodyOf(body, likely)
    const pace = paceNow(laterBy(goal, day), then, cfg)
    if (pace.reached) return { days, daysToGoal: day, stop: null }
    if (pace.block) return never(pace.block)
    const plan = planFor(holds(likely.kg), pace, then, cfg)
    limit = plan.limit
    if (limit && plan.kgPerWeek >= 0) return never(limit)
    const isCheckIn = day > 0 && day % every === 0
    if (isCheckIn && Math.abs(plan.kcal - kcal) >= smallestStep) kcal = plan.target
    likely = dayLater(likely, kcal - holds(likely.kg), cfg)
    low = dayLater(low, kcal - holds(low.kg) - burnSd, cfg)
    high = dayLater(high, kcal - holds(high.kg) + burnSd, cfg)
    days.push({ kg: likely.kg, low: low.kg, high: high.kg })
  }
  return never(limit)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function steadily({ body, maintenance, eats, targetKg, cfg }: Habit): Steady {
  const isThere = (kg: number): boolean =>
    targetKg !== null && (body.weightKg <= targetKg ? kg >= targetKg : kg <= targetKg)
  let now = tissueOf(body)
  const days = [now.kg]
  for (let day = 0; day < FIVE_YEARS; day++) {
    if (isThere(now.kg)) return { days, daysToGoal: day }
    now = dayLater(now, eats - heldBy(now.kg, { body, maintenance, cfg }), cfg)
    days.push(now.kg)
  }
  return { days, daysToGoal: null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tissueOf(body: Body): Tissue {
  return { kg: body.weightKg, fatKg: composition(body).fatKg }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function heldBy(kg: number, { body, maintenance, cfg }: Pick<Habit, 'body' | 'maintenance' | 'cfg'>): number {
  return maintenance + (cfg.burnPerKg * (kg - body.weightKg)) / (1 - cfg.intakeFollow)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function laterBy(goal: GoalState, days: number): GoalState {
  return typeof goal.daysLeft === 'number' ? { ...goal, daysLeft: goal.daysLeft - days } : goal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bodyOf(body: Body, { kg, fatKg }: Tissue): Body {
  return { ...body, weightKg: kg, measured: { bodyFatPct: (100 * fatKg) / kg } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function dayLater({ kg, fatKg }: Tissue, over: number, cfg: EnergyConfig): Tissue {
  const change = (over * (1 - cfg.intakeFollow)) / kcalPerKg(fatKg, over > 0, cfg)
  return { kg: kg + change, fatKg: Math.max(2, fatKg + (change * fatKg) / (fatKg + cfg.forbes)) }
}
