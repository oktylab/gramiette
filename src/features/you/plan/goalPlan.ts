import type { PaceWay } from '@/components/energy/paceWay'
import type { EnergyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { addDays } from '@/domain/days'
import type { GoalKind } from '@/domain/goals'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { becauseOf } from '@/rules/energy/plan/advice'
import { forecast } from '@/rules/energy/plan/forecast'
import { hasOwnPace, paceNow } from '@/rules/energy/plan/goal'
import { choiceOf, goalOn, ownOf, ownPaceProblem, type OwnPaceProblem } from '@/rules/energy/plan/ownPace'
import { planFor } from '@/rules/energy/plan/plan'
import { proposeFor } from '@/rules/energy/plan/propose'
import type { TargetBody } from '@/rules/energy/targets/macroTargets'
import { splitEnergy } from '@/rules/energy/targets/split'
import { type GoalDraft, isSameGoal, savedGoal } from './goalDraft'

export interface PlanNow {
  body: TargetBody
  state: ReadyEnergy
  cfg: EnergyConfig
  own: OwnTargets
}

export interface GoalPlan
  extends Pick<ReadyEnergy['advice'], 'plan' | 'because'>, Pick<ReadyEnergy['forecast'], 'date' | 'stop'> {
  saved: boolean
  reached: boolean
  planned: MacroTargets & { energy: number }
  energy: number
  targets: MacroTargets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function planGoal(goal: GoalDraft, now: PlanNow, isAgain = false): GoalPlan {
  const { body, state, cfg } = now
  if (!isAgain && isSameGoal(goal, savedGoal(state))) return savedPlan(now)
  const { advice, burn, today } = state
  const way = goalOn(goal, today)
  const pace = paceNow(way, body, cfg)
  const plan = planFor(burn.maintenance, pace, body, cfg)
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
export function paceProblem(goal: GoalDraft, { body, state, cfg }: PlanNow): OwnPaceProblem | null {
  const { burn, today } = state
  const own = choiceOf(goal) === 'custom' ? ownOf(goal) : null
  const way = { body, goal: goalOn(goal, today), maintenance: burn.maintenance, burnSd: burn.sd, cfg }
  return own && ownPaceProblem(own, way, today)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function savedPlan(now: PlanNow): GoalPlan {
  const { state } = now
  const { advice, forecast: way, goal, pace, current, proposed, last, today } = state
  const isDecided = last?.date === today && last.status !== 'skipped'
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
