import type { ReactElement } from 'react'
import { PacePicker } from '@/components/energy/PacePicker'
import { isMoving } from '@/rules/energy/plan/goal'
import type { OwnPaceProblem } from '@/rules/energy/plan/ownPace'
import { type GoalPlan, wayOf } from './goalPlan'
import type { GoalDraftForm } from './useGoalDraft'

interface GoalPaceProps {
  draft: GoalDraftForm
  plan: GoalPlan
  problem: OwnPaceProblem | null
  leftKg: number | null
  today: string
}

export function GoalPace({ draft, plan, problem, leftKg, today }: GoalPaceProps): ReactElement | null {
  if (!isMoving(draft.goal.kind)) return null
  return (
    <PacePicker
      goal={draft.goal}
      way={wayOf(plan)}
      problem={problem}
      leftKg={leftKg}
      today={today}
      hasKcal={false}
      onChoose={(pace) => draft.choosePace(pace, plan.plan.kgPerWeek)}
      onSet={draft.setPace}
    />
  )
}
