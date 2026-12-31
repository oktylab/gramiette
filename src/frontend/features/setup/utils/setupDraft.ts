import { SETUP_GOAL_SHARE, type SetupStepName } from '@/frontend/features/setup/config/setup'
import type { SetupDraft } from '@/frontend/features/setup/schemas/setupDraft'
import { BODY_USUAL } from '@/frontend/config/body'
import { fitsKind } from '@/frontend/utils/energy/energyGoals'
import { pickedPace, typedPace } from '@/frontend/utils/energy/energyOwnPace'
import type { SavedGoal } from '@/shared/calculations/energy/goal'
import { leastHealthyKg } from '@/shared/calculations/energy/lowWeight'
import type { GoalKind, PaceChoice } from '@/shared/enums/goals'
import type { User } from '@/shared/schemas/profile/profile'
import { tenths } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function answersOf(
  user: Pick<
    User,
    'sex' | 'calcAs' | 'birthYear' | 'heightCm' | 'everyday' | 'trainingDays' | 'activityFactor' | 'unitSystem'
  >,
  weightKg: number | null,
  stored: SavedGoal | null,
  given: Partial<SetupDraft>,
): SetupDraft {
  const { sex, calcAs, birthYear, heightCm, everyday, trainingDays, activityFactor, unitSystem } = user
  return {
    sex,
    calcAs,
    birthYear,
    heightCm,
    weightKg,
    everyday,
    trainingDays: trainingDays ?? 3,
    activityFactor,
    goal: stored?.kind ?? null,
    pace: null,
    own: null,
    typed: stored && typedPace(stored),
    targetKg: stored?.targetKg ?? null,
    stored,
    unitSystem,
    ...given,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftWithKind(draft: SetupDraft, goal: GoalKind): Partial<SetupDraft> {
  if (goal === draft.goal) return {}
  const { weightKg, targetKg, stored } = draft
  const before = stored?.targetKg ?? null
  const isBack = stored?.kind === goal || fitsKind(before, goal, weightKg)
  const again = isBack ? before : null
  return { goal, targetKg: fitsKind(targetKg, goal, weightKg) ? targetKg : again, pace: null, own: null, typed: null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftWithPace(
  draft: SetupDraft,
  goal: SavedGoal | null,
  pace: PaceChoice,
  shownKgPerWeek: number,
): Partial<SetupDraft> {
  return { pace, ...pickedPace({ goal, typed: draft.typed }, pace, shownKgPerWeek, draft.unitSystem) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function startOf(step: SetupStepName, draft: SetupDraft, year = new Date().getFullYear()): Partial<SetupDraft> {
  const { birthYear, heightCm, weightKg, targetKg } = draft
  if (step === 'birth') return { birthYear: birthYear ?? year - BODY_USUAL.age }
  if (step === 'height') return { heightCm: heightCm ?? BODY_USUAL.heightCm }
  if (step === 'weight') return { weightKg: weightKg ?? BODY_USUAL.weightKg }
  if (step === 'target') return { targetKg: targetKg ?? goalWeight(draft) }
  return {}
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goalWeight({ goal, weightKg, heightCm }: SetupDraft): number {
  const now = weightKg ?? BODY_USUAL.weightKg
  if (goal === 'gain') return Math.round(now * SETUP_GOAL_SHARE.gain)
  const least = Math.ceil(leastHealthyKg(heightCm ?? BODY_USUAL.heightCm))
  return tenths(Math.min(now - 1, Math.max(Math.round(now * SETUP_GOAL_SHARE.lose), least)))
}
