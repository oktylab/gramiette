import type { MacroTargets, OwnTargets } from '@/shared/schemas/energy/targets'
import { forecastEnd } from '@/frontend/utils/energy/energyPaceWay'
import type { EnergyConfig } from '@/shared/calculations/energy/energyConfig'
import { hasOwnPace, paceNow } from '@/shared/calculations/energy/pace'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { GoalKind } from '@/shared/enums/goals'
import { becauseOf, planFor } from '@/shared/calculations/energy/plan'
import { forecast } from '@/shared/calculations/energy/forecast'
import { goalOn, type SavedGoal } from '@/shared/calculations/energy/goal'
import { proposeFor } from '@/frontend/utils/energy/energyPropose'
import type { TargetBody } from '@/shared/calculations/energy/macroTargets'
import { splitEnergy } from '@/shared/calculations/energy/split'
import { isSameGoal, savedGoal } from './youGoalDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouPlanNow {
  body: TargetBody
  state: ReadyEnergy
  cfg: EnergyConfig
  own: OwnTargets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouGoalPlan
  extends Pick<ReadyEnergy['advice'], 'plan' | 'because'>, Pick<ReadyEnergy['forecast'], 'date' | 'stop'> {
  saved: boolean
  reached: boolean
  planned: MacroTargets & { energy: number }
  energy: number
  targets: MacroTargets
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function planGoal(goal: SavedGoal, now: YouPlanNow, isAgain = false): YouGoalPlan {
  const { body, state, cfg } = now
  if (!isAgain && isSameGoal(goal, savedGoal(state))) return savedPlan(now)
  const { advice, burn, today } = state
  const way = goalOn(goal, today)
  const pace = paceNow(way, body, cfg)
  const plan = planFor(burn.maintenance, pace, body, cfg)
  const { energy, because } = hasOwnPace(goal)
    ? { energy: plan.target, because: becauseOf(plan.target, plan, true) }
    : proposeFor(plan, advice, body, cfg)
  const split = (kcal: number): YouGoalPlan['planned'] => splitFor(kcal, goal.kind, now)
  const end = forecast({ body, goal: way, maintenance: burn.maintenance, burnSd: burn.sd, eats: energy, cfg })
  return {
    saved: false,
    reached: pace.reached,
    plan,
    because,
    ...forecastEnd(end, today),
    planned: split(plan.target),
    energy,
    targets: split(energy),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function splitFor(
  energy: number,
  kind: GoalKind,
  { state, body, cfg, own }: YouPlanNow,
): YouGoalPlan['planned'] {
  const { current } = state
  return { ...current, ...splitEnergy({ energy, kind, current, own, body, cfg }), energy }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function savedPlan(now: YouPlanNow): YouGoalPlan {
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
