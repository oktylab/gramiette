import { useState } from 'react'
import type { ReadyEnergy } from '@/contracts/energy'
import type { GoalKind, OwnPace, PaceChoice } from '@/domain/goals'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { deficitBlock } from '@/rules/energy/goal'
import type { TargetBody } from '@/rules/energy/targets'
import { type GoalChoice, type GoalDraft, opened, savedGoal, withKind, withPace, withWeight } from './goalDraft'
import { withoutKcal } from '@/features/you/plan/numbers/planNumbers'

export interface GoalDraftForm extends Pick<GoalChoice, 'goal'> {
  savedKind: GoalKind
  setKind: (kind: GoalKind) => void
  setWeight: (targetKg: number | null) => void
  choosePace: (pace: PaceChoice, shownKgPerWeek: number) => void
  setPace: (own: OwnPace) => void
  /** calories that were typed go */
  clearKcal: () => void
}

// The goal, its weight and the pace.
export function useGoalDraft(state: ReadyEnergy, body: TargetBody): GoalDraftForm {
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
    if (block && isDown) return toast(t(`you.goal.block.${block}.why`), { bad: true })
    setChoice(opened(next))
  }

  function setPace(own: OwnPace): void {
    const next: GoalDraft = { ...goal, pace: 'custom', ...own }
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
