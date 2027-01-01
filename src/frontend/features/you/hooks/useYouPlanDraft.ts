import type { OwnTarget } from '@/shared/enums/energy'
import type { MacroTargets } from '@/shared/schemas/energy/targets'
import { NO_OWN_PACE } from '@/shared/config/energy/pace'
import { useState } from 'react'
import { energyConfig } from '@/shared/calculations/energy/energyConfig'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { YouTargetField } from '@/frontend/features/you/utils/plan/youTargetField'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { TargetBody } from '@/shared/calculations/energy/macroTargets'
import { type YouGoalPlan, planGoal, type YouPlanNow } from '@/frontend/features/you/utils/plan/youGoalPlan'
import {
  automaticOf,
  isSameOwn,
  isSamePlan,
  typedIn,
  youPlanNumbers,
} from '@/frontend/features/you/utils/plan/youPlanNumbers'
import { withoutKcal } from '@/frontend/features/you/utils/plan/youGoalDraft'
import { type YouGoalDraftForm, useYouGoalDraft } from './useYouGoalDraft'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouPlanDraft extends Pick<YouPlanNow, 'own'> {
  goal: YouGoalDraftForm
  now: YouPlanNow
  plan: YouGoalPlan
  numbers: MacroTargets
  isChanged: boolean
  isTyped: (field: OwnTarget | 'energy') => boolean
  automatic: (field: OwnTarget | 'energy') => number | undefined
  type: (field: OwnTarget | 'energy', value: number | null) => void
  setOther: (field: YouTargetField, value: number | undefined) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouPlanDraft(state: ReadyEnergy, body: TargetBody, isTypedRow: boolean): YouPlanDraft {
  const { user } = useApp()
  const cfg = energyConfig(user.settings.energyModel)
  const goal = useYouGoalDraft(state, body)
  const [typed, setTyped] = useState(() => {
    const own = typedIn({ state, own: user.settings.ownTargets }, isTypedRow)
    return { was: own, own }
  })
  const [others, setOthers] = useState<MacroTargets>({})
  const [isAgain, setIsAgain] = useState(false)

  const { was, own } = typed
  const now = { body, state, cfg, own }
  const { kind, kcalPerDay } = goal.goal
  const plan = planGoal(goal.goal, now, isAgain)
  const numbers = { ...youPlanNumbers(plan, now, was, kind), ...others }
  const energy = numbers.energy ?? plan.energy
  const isTypedDay = isTypedRow && plan.saved && energy !== state.advice.plan.target

  function type(field: OwnTarget | 'energy', value: number | null): void {
    if (field !== 'energy') return setTyped({ was, own: { ...own, [field]: value ?? undefined } })
    setIsAgain(value === null)
    if (value === null) goal.clearKcal()
    else goal.setPace({ ...NO_OWN_PACE, kcalPerDay: Math.round(value) })
  }

  return {
    goal,
    now,
    own,
    plan,
    numbers,
    isChanged: !state.goal || !plan.saved || !isSameOwn(own, was) || !isSamePlan(numbers, state.current),
    isTyped: (field) => (field === 'energy' ? typeof kcalPerDay === 'number' || isTypedDay : own[field] !== undefined),
    automatic: (field) =>
      field === 'energy'
        ? planGoal(withoutKcal(goal.goal, body.weightKg, user.unitSystem), now, true).energy
        : automaticOf(field, energy, now, kind),
    type,
    setOther: (field, value) => setOthers({ ...others, [field]: value }),
  }
}
