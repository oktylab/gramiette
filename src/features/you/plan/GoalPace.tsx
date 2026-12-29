import type { ReactElement } from 'react'
import { PacePicker } from '@/components/goal/PacePicker'
import { isMoving } from '@/rules/energy/goal'
import type { OwnPaceProblem } from '@/rules/energy/ownPaceProblem'
import { type GoalPlan, wayOf } from './goalPlan'
import type { GoalDraftForm } from './useGoalDraft'

interface GoalPaceProps {
  draft: GoalDraftForm
  plan: GoalPlan
  problem: OwnPaceProblem | null
  /** below 0 when losing, null without a goal weight to reach */
  leftKg: number | null
  today: string
}

// Nothing for a goal that has no pace.
export function GoalPace({ draft, plan, problem, leftKg, today }: GoalPaceProps): ReactElement | null {
  if (!isMoving(draft.goal.kind)) return null
  return (
    <div id="pace">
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
    </div>
  )
}
