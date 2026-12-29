import type { EnergyConfig } from '@/config/settings/energy'
import { DAYS_A_WEEK } from '@/domain/days'
import type { DeficitBlock, PlanLimit } from '@/domain/energy'
import { type Body, composition } from './body'
import { kcalPerKg } from './burn'
import { type GoalState, hasOwnPace, paceNow } from './goal'
import { planFor } from './plan'

export const FIVE_YEARS = 365 * 5

export interface Course {
  body: Body
  goal: GoalState
  maintenance: number
  /** one standard deviation of the burn: how far the band goes either way */
  burnSd: number
  /** kcal a day until the next check-in */
  eats: number
  /** in so many days, usually those of the setting; from then on the target follows the plan */
  nextCheckIn?: number | undefined
  cfg: EnergyConfig
}

export interface Habit extends Pick<Course, 'body' | 'maintenance' | 'cfg'> {
  /** kcal a day, every day */
  eats: number
  targetKg: number | null
}

export interface Steady {
  /** kg; the first is today */
  days: number[]
  /** null as in a forecast */
  daysToGoal: number | null
}

export interface ForecastDay {
  kg: number
  low: number
  high: number
}

export interface Forecast {
  /** the first is today, the last the one on which the goal is reached or the plan stops */
  days: ForecastDay[]
  /** null without a goal weight, and when it is never reached or not in five years */
  daysToGoal: number | null
  /** where the plan ends without reaching the goal weight, and why */
  stop: { by: DeficitBlock | PlanLimit; kg: number } | null
}

interface Tissue {
  kg: number
  fatKg: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Day by day under the plan of that day, with the pace, the landing and the limits as they are at that weight. What the
// person set is followed to the kcal, else a kilo a week would not stay one.
export function forecast({ body, goal, maintenance, burnSd, eats, nextCheckIn, cfg }: Course): Forecast {
  const every = cfg.checkInEvery || DAYS_A_WEEK
  const first = nextCheckIn ?? every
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
    // the burn is no higher than the limit: nothing comes off
    if (limit && plan.kgPerWeek >= 0) return never(limit)
    const isCheckIn = day >= first && (day - first) % every === 0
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
// The same food every day, whatever the plan says: where the days of now lead. Ends at the goal weight.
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
// The food that holds this weight. A lighter body burns less, and less food lowers the burn once more, so it falls faster.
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
// `over`: kcal eaten above what holds the weight. Fat and lean go in the shares of Forbes (Hall 2008).
function dayLater({ kg, fatKg }: Tissue, over: number, cfg: EnergyConfig): Tissue {
  const change = (over * (1 - cfg.intakeFollow)) / kcalPerKg(fatKg, over > 0, cfg)
  return { kg: kg + change, fatKg: Math.max(2, fatKg + (change * fatKg) / (fatKg + cfg.forbes)) }
}
