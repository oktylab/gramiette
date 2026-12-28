import type { EnergyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import type { GoalKind } from '@/domain/goals'
import type { MacroTargets } from '@/domain/targets'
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
export function planGoal(goal: GoalDraft, body: TargetBody, state: ReadyEnergy, cfg: EnergyConfig): GoalPlan {
  if (isSameGoal(goal, savedGoal(state))) return savedPlan(state, body, cfg)
  const { advice, burn, current, today } = state
  const now = goalOn(goal, today)
  const pace = paceNow(now, body, cfg)
  const plan = planFor(burn.maintenance, pace, body, cfg)
  // what the person set counts in full from today
  const { energy, because } = hasOwnPace(goal)
    ? { energy: plan.target, because: becauseOf(plan.target, plan, true) }
    : proposeFor(plan, advice, body, cfg)
  const split = (kcal: number): GoalPlan['planned'] => splitFor(kcal, goal.kind, { current, body, cfg })
  const way = forecast({ body, goal: now, maintenance: burn.maintenance, burnSd: burn.sd, eats: energy, cfg })
  return {
    saved: false,
    reached: pace.reached,
    plan,
    because,
    date: way.daysToGoal === null ? null : addDays(today, way.daysToGoal),
    stop: way.stop,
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
export function paceProblem(
  goal: GoalDraft,
  body: TargetBody,
  { burn, today }: ReadyEnergy,
  cfg: EnergyConfig,
): OwnPaceProblem | null {
  const own = choiceOf(goal) === 'custom' ? ownOf(goal) : null
  const way = { body, goal: goalOn(goal, today), maintenance: burn.maintenance, burnSd: burn.sd, cfg }
  return own && ownPaceProblem(own, way, today)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One step a day, and none in a maintenance week: until the next one the target stays what it is.
function savedPlan(state: ReadyEnergy, body: TargetBody, cfg: EnergyConfig): GoalPlan {
  const { advice, forecast: way, goal, pace, current, proposed, last, today } = state
  const isDecided = !!state.break || (last?.date === today && last.status !== 'skipped')
  const known = {
    saved: true,
    reached: pace.reached,
    plan: advice.plan,
    because: advice.because,
    date: way.date,
    stop: way.stop,
    planned: splitFor(advice.plan.target, goal?.kind ?? 'maintain', { current, body, cfg }),
  }
  return isDecided && current?.energy !== undefined
    ? { ...known, energy: current.energy, targets: current }
    : { ...known, energy: advice.energy, targets: proposed }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function splitFor(
  energy: number,
  kind: GoalKind,
  known: { current: MacroTargets | null; body: TargetBody; cfg: EnergyConfig },
): GoalPlan['planned'] {
  return { ...known.current, ...splitEnergy({ energy, kind, ...known }), energy }
}
