import type { OwnPace } from '@/shared/schemas/energy/goals'
import { useState } from 'react'
import type { ReadyEnergy } from '@/shared/schemas/energy/energy'
import type { GoalKind, PaceChoice } from '@/shared/enums/goals'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { useApp } from '@/frontend/hooks/app/useApp'
import { deficitBlock } from '@/shared/calculations/energy/lowWeight'
import type { TargetBody } from '@/shared/calculations/energy/macroTargets'
import {
  type YouGoalChoice,
  opened,
  savedGoal,
  withKind,
  withoutKcal,
  withPace,
  withWeight,
} from '@/frontend/features/you/utils/plan/youGoalDraft'
import type { SavedGoal } from '@/shared/calculations/energy/goal'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouGoalDraftForm extends Pick<YouGoalChoice, 'goal'> {
  savedKind: GoalKind
  setKind: (kind: GoalKind) => void
  setWeight: (targetKg: number | null) => void
  choosePace: (pace: PaceChoice, shownKgPerWeek: number) => void
  setPace: (own: OwnPace) => void
  clearKcal: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useYouGoalDraft(state: ReadyEnergy, body: TargetBody): YouGoalDraftForm {
  const { t, user } = useApp()
  const now = { weightKg: body.weightKg, unitSystem: user.unitSystem, today: state.today }
  const saved = savedGoal(state)
  const [choice, setChoice] = useState(() => opened(saved))
  const { goal } = choice

  function setWeight(targetKg: number | null): void {
    const next = withWeight(goal, targetKg, now)
    if (next.kind === goal.kind) return setChoice({ ...choice, goal: next })
    const block = deficitBlock(body)
    const isDown = next.kind === 'lose' || next.kind === 'recomp'
    if (block && isDown) return noticeToasts.show(t(`you.goal.block.${block}.why`), { bad: true })
    setChoice(opened(next))
  }

  function setPace(own: OwnPace): void {
    const next: SavedGoal = { ...goal, pace: 'custom', ...own }
    setChoice({ goal: next, typed: own })
  }

  return {
    goal,
    savedKind: saved.kind,
    setKind: (kind) => kind !== goal.kind && setChoice(opened(withKind(goal, kind, now))),
    setWeight,
    choosePace: (pace, shownKgPerWeek) => setChoice(withPace(choice, pace, shownKgPerWeek, now)),
    setPace,
    clearKcal: () => setChoice(opened(withoutKcal(goal, body.weightKg, user.unitSystem))),
  }
}
