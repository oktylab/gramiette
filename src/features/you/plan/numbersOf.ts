import { NO_OWN_PACE } from '@/domain/goals'
import { type MacroTargets, OWN_TARGETS, type OwnTargets } from '@/domain/targets'
import type { UnitSystem } from '@/domain/units'
import { isMoving } from '@/rules/energy/plan/goal'
import { goalWith } from '@/rules/energy/plan/ownPace'
import type { GoalDraft } from './goalDraft'
import { type GoalPlan, type PlanNow, splitFor } from './goalPlan'

export type OwnTarget = (typeof OWN_TARGETS)[number]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function typedIn({ state, own }: Pick<PlanNow, 'state' | 'own'>, isTypedRow: boolean): OwnTargets {
  const isOlder = isTypedRow && isSameOwn(own, {})
  const typed: OwnTargets = {}
  for (const field of OWN_TARGETS) {
    const value = state.current?.[field]
    const isOwn = own[field] !== undefined || (isOlder && value !== state.ruled.targets[field])
    if (isOwn && value !== undefined) typed[field] = own[field] ?? value
  }
  return typed
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function numbersOf(plan: GoalPlan, now: PlanNow, was: OwnTargets, kind: GoalDraft['kind']): MacroTargets {
  const { own, state } = now
  const base = (plan.saved && state.current) || plan.targets
  if (plan.saved && isSameOwn(own, was)) return base
  return { ...splitFor(base.energy ?? plan.energy, kind, now), water: own.water ?? waterOf(base, state, was) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function waterOf({ water }: MacroTargets, { ruled }: PlanNow['state'], was: OwnTargets): number | undefined {
  return was.water === undefined ? water : ruled.targets.water
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isSameOwn(one: OwnTargets, other: OwnTargets): boolean {
  return OWN_TARGETS.every((field) => one[field] === other[field])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function automaticOf(
  field: OwnTarget,
  energy: number,
  now: PlanNow,
  kind: GoalDraft['kind'],
): number | undefined {
  if (field === 'water') return now.state.ruled.targets.water
  return splitFor(energy, kind, { ...now, own: { ...now.own, [field]: undefined } })[field]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withoutKcal(goal: GoalDraft, weightKg: number, unitSystem: UnitSystem): GoalDraft {
  if (typeof goal.kcalPerDay !== 'number') return goal
  if (isMoving(goal.kind)) return goalWith('normal', goal, weightKg, unitSystem)
  return { ...goal, ...NO_OWN_PACE, pace: null }
}
