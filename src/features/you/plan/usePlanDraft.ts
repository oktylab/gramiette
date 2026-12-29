import { useState } from 'react'
import { energyConfig } from '@/config/settings/energy'
import type { ReadyEnergy } from '@/contracts/energy'
import { NO_OWN_PACE } from '@/domain/goals'
import type { MacroTargets, OwnTargets } from '@/domain/targets'
import { useApp } from '@/page/app/useApp'
import type { TargetBody } from '@/rules/energy/targets'
import { type GoalPlan, planGoal, type PlanNow } from './goalPlan'
import { automaticOf, isSameOwn, numbersOf, type OwnTarget, typedIn, withoutKcal } from './planNumbers'
import { MAIN_TARGETS, MORE_TARGETS, type TargetField } from './targetFields'
import { type GoalDraftForm, useGoalDraft } from './useGoalDraft'

export interface PlanDraft extends Pick<PlanNow, 'own'> {
  goal: GoalDraftForm
  now: PlanNow
  plan: GoalPlan
  /** a day, as it would be saved */
  numbers: MacroTargets
  isChanged: boolean
  isTyped: (field: OwnTarget | 'energy') => boolean
  automatic: (field: OwnTarget | 'energy') => number | undefined
  /** null: worked out again */
  type: (field: OwnTarget | 'energy', value: number | null) => void
  setOther: (field: TargetField, value: number | undefined) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The whole page: the goal, and the daily numbers with what was typed over them.
export function usePlanDraft(state: ReadyEnergy, body: TargetBody, isTypedRow: boolean): PlanDraft {
  const { user } = useApp()
  const cfg = energyConfig(user.settings.energyModel)
  const goal = useGoalDraft(state, body)
  const [was] = useState(() => typedIn({ state, own: user.settings.ownTargets }, isTypedRow))
  const [own, setOwn] = useState<OwnTargets>(was)
  const [others, setOthers] = useState<MacroTargets>({})
  const [isAgain, setAgain] = useState(false)

  const now = { body, state, cfg, own }
  const { kind, kcalPerDay } = goal.goal
  const plan = planGoal(goal.goal, now, isAgain)
  const numbers = { ...numbersOf(plan, now, was, kind), ...others }
  const energy = numbers.energy ?? plan.energy
  // typed for a day, in a version that kept no other sign of it
  const isTypedDay = isTypedRow && plan.saved && energy !== state.advice.plan.target

  function type(field: OwnTarget | 'energy', value: number | null): void {
    if (field !== 'energy') return setOwn({ ...own, [field]: value ?? undefined })
    setAgain(value === null)
    if (value === null) goal.clearKcal()
    else goal.setPace({ ...NO_OWN_PACE, kcalPerDay: Math.round(value) })
  }

  return {
    goal,
    now,
    own,
    plan,
    numbers,
    isChanged: !state.goal || !plan.saved || !isSameOwn(own, was) || !isSame(numbers, state.current),
    isTyped: (field) => (field === 'energy' ? typeof kcalPerDay === 'number' || isTypedDay : own[field] !== undefined),
    automatic: (field) =>
      field === 'energy'
        ? planGoal(withoutKcal(goal.goal, body.weightKg, user.unitSystem), now, true).energy
        : automaticOf(field, energy, now, kind),
    type,
    setOther: (field, value) => setOthers({ ...others, [field]: value }),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isSame(numbers: MacroTargets, current: MacroTargets | null): boolean {
  return [...MAIN_TARGETS, ...MORE_TARGETS].every((field) => numbers[field] === current?.[field])
}
