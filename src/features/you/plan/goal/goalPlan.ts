import type { EnergyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import type { GoalKind } from '@/domain/goals'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import type { PaceWay } from '@/components/goal/paceWay'
import { forecast } from '@/rules/energy/forecast'
import { hasOwnPace, paceNow } from '@/rules/energy/goal'
import { planFor } from '@/rules/energy/plan'
import { choiceOf, goalOn, ownOf } from '@/rules/energy/ownPace'
import { type OwnPaceProblem, ownPaceProblem } from '@/rules/energy/ownPaceProblem'
import { becauseOf, proposeFor } from '@/rules/energy/propose'
import { splitEnergy } from '@/rules/energy/split'
import type { TargetBody } from '@/rules/energy/targets'
import { type GoalDraft, isSameGoal, savedGoal } from './goalDraft'

// Who the page is for, with what stands typed on it.
export interface PlanNow {
  body: TargetBody
  state: ReadyEnergy
  cfg: EnergyConfig
  own: OwnTargets
}

export interface GoalPlan
  extends Pick<ReadyEnergy['advice'], 'plan' | 'because'>, Pick<ReadyEnergy['forecast'], 'date' | 'stop'> {
  /** the goal is the one that is saved */
  saved: boolean
  /** the goal weight is there: hold */
  reached: boolean
  /** what the plan asks for once it is reached */
  planned: MacroTargets & { energy: number }
  /** kcal a day from today on: the plan, or a step towards it */
  energy: number
  targets: MacroTargets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The goal as saved gets the check-in's own answer, any other one the same sum: one number everywhere.
export function planGoal(goal: GoalDraft, now: PlanNow, isAgain = false): GoalPlan {
  const { body, state, cfg } = now
  if (!isAgain && isSameGoal(goal, savedGoal(state))) return savedPlan(now)
  const { advice, burn, today } = state
  const way = goalOn(goal, today)
  const pace = paceNow(way, body, cfg)
  const plan = planFor(burn.maintenance, pace, body, cfg)
  // what the person set counts in full from today
  const { energy, because } = hasOwnPace(goal)
    ? { energy: plan.target, because: becauseOf(plan.target, plan, true) }
    : proposeFor(plan, advice, body, cfg)
  const split = (kcal: number): GoalPlan['planned'] => splitFor(kcal, goal.kind, now)
  const end = forecast({ body, goal: way, maintenance: burn.maintenance, burnSd: burn.sd, eats: energy, cfg })
  return {
    saved: false,
    reached: pace.reached,
    plan,
    because,
    date: end.daysToGoal === null ? null : addDays(today, end.daysToGoal),
    stop: end.stop,
    planned: split(plan.target),
    energy,
    targets: split(energy),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayOf({ planned, plan, date, stop }: GoalPlan): PaceWay {
  const { kgPerWeek, limit, warnings } = plan
  return { kcal: planned.energy, kgPerWeek, date, stop, limit, warnings }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Only what the person set can be wrong: a preset is held at the least food, and says so.
export function paceProblem(goal: GoalDraft, { body, state, cfg }: PlanNow): OwnPaceProblem | null {
  const { burn, today } = state
  const own = choiceOf(goal) === 'custom' ? ownOf(goal) : null
  const way = { body, goal: goalOn(goal, today), maintenance: burn.maintenance, burnSd: burn.sd, cfg }
  return own && ownPaceProblem(own, way, today)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One step a day, and none in a maintenance week: until the next one the target stays what it is.
function savedPlan(now: PlanNow): GoalPlan {
  const { state } = now
  const { advice, forecast: way, goal, pace, current, proposed, last, today } = state
  const isDecided = !!state.break || (last?.date === today && last.status !== 'skipped')
  const known = {
    saved: true,
    reached: pace.reached,
    plan: advice.plan,
    because: advice.because,
    date: way.date,
    stop: way.stop,
    planned: splitFor(advice.plan.target, goal?.kind ?? 'maintain', now),
  }
  return isDecided && current?.energy !== undefined
    ? { ...known, energy: current.energy, targets: current }
    : { ...known, energy: advice.energy, targets: proposed }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function splitFor(energy: number, kind: GoalKind, { state, body, cfg, own }: PlanNow): GoalPlan['planned'] {
  const { current } = state
  return { ...current, ...splitEnergy({ energy, kind, current, own, body, cfg }), energy }
}
