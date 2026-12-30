import type { ReadyEnergy } from '@/contracts/energy'
import type { GoalKind, OwnPace, PaceChoice } from '@/domain/goals'
import type { UnitSystem } from '@/domain/units'
import { kindFor } from '@/rules/energy/plan/goal'
import {
  asSaved,
  choiceOf,
  goalWith,
  isSameOwnPace,
  ownOf,
  paceAgain,
  type SavedGoal,
  wayToChange,
} from '@/rules/energy/plan/ownPace'

const HOLD: GoalDraft = { kind: 'maintain', pctPerWeek: 0, targetKg: null, taper: true }

export type GoalDraft = SavedGoal

interface Now {
  weightKg: number
  unitSystem: UnitSystem
  today: string
}

export interface GoalChoice {
  goal: GoalDraft
  typed: OwnPace | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function savedGoal({ goal }: Pick<ReadyEnergy, 'goal'>): GoalDraft {
  return goal ? asSaved(goal) : HOLD
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function opened(goal: GoalDraft): GoalChoice {
  return { goal, typed: choiceOf(goal) === 'custom' ? ownOf(goal) : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withKind(goal: GoalDraft, kind: GoalKind, { weightKg, unitSystem }: Now): GoalDraft {
  const fits = goal.targetKg !== null && kindFor(weightKg, goal.targetKg, kind) === kind
  return goalWith('normal', { kind, targetKg: fits ? goal.targetKg : null }, weightKg, unitSystem)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withWeight(goal: GoalDraft, targetKg: number | null, now: Now): GoalDraft {
  const kind = targetKg === null ? goal.kind : kindFor(now.weightKg, targetKg, goal.kind)
  if (kind !== goal.kind) return goalWith('normal', { kind, targetKg }, now.weightKg, now.unitSystem)
  const own = ownOf(goal)
  return { ...goal, targetKg, ...(own && paceAgain(own, targetKg && targetKg - now.weightKg, now.today)) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withPace(choice: GoalChoice, pace: PaceChoice, shownKgPerWeek: number, now: Now): GoalChoice {
  const { goal, typed } = choice
  const { weightKg, unitSystem, today } = now
  const own = typed ?? wayToChange(goal, shownKgPerWeek, unitSystem)
  if (pace !== 'custom')
    return { goal: goalWith(pace, goal, weightKg, unitSystem), typed: choiceOf(goal) === 'custom' ? own : typed }
  const { targetKg } = goal
  return { goal: { ...goal, pace, ...paceAgain(own, targetKg && targetKg - weightKg, today) }, typed }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isSameGoal(one: GoalDraft, other: GoalDraft): boolean {
  return (
    one.kind === other.kind &&
    one.pctPerWeek === other.pctPerWeek &&
    one.targetKg === other.targetKg &&
    one.taper === other.taper &&
    choiceOf(one) === choiceOf(other) &&
    isSameOwnPace(ownOf(one), ownOf(other))
  )
}
