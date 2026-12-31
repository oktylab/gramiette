import { SETUP_FIELDS, type SetupStepName } from '@/frontend/features/setup/config/setup'
import type { SetupDraft, SetupProblem } from '@/frontend/features/setup/schemas/setupDraft'
import type { App } from '@/frontend/hooks/app/useApp'
import { bodyRanges } from '@/frontend/utils/body/bodyRanges'
import { heightText } from '@/frontend/utils/body/bodyHeightText'
import { fitsKind } from '@/frontend/utils/energy/energyGoals'
import { energyLeastWeight } from '@/frontend/utils/energy/energyLeastWeight'
import { isMoving } from '@/shared/calculations/energy/goal'
import { isTooLightToLose } from '@/shared/calculations/energy/lowWeight'
import { PACE } from '@/shared/config/energy/pace'
import { kgToLb } from '@/shared/utils/units'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isUnanswered(step: SetupStepName, { sex, everyday, goal }: SetupDraft): boolean {
  if (step === 'sex') return !sex
  if (step === 'day') return !everyday
  return step === 'goal' && !goal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problemOn(step: SetupStepName, draft: SetupDraft): SetupProblem | null {
  if (step === 'target') return goalProblem(draft)
  const asked: Partial<Record<SetupStepName, SetupProblem['field']>> = SETUP_FIELDS
  const found = bodyProblem(draft)
  return found && found.field === asked[step] ? found : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bodyProblem(draft: SetupDraft): SetupProblem | null {
  if (!draft.sex) return { field: 'sex', empty: true }
  const ranges = bodyRanges()
  for (const field of ['birthYear', 'heightCm', 'weightKg'] as const) {
    const value = draft[field]
    if (value === null) return { field, empty: true }
    if (value < ranges[field].min || value > ranges[field].max) return { field, empty: false }
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goalProblem(draft: SetupDraft): SetupProblem | null {
  const { goal, weightKg, targetKg } = draft
  if (!goal || !isMoving(goal) || weightKg === null || targetKg === null) return null
  const { min, max } = bodyRanges().weightKg
  const isRight = targetKg >= min && targetKg <= max && fitsKind(targetKg, goal, weightKg) && !isTooLight(draft)
  return isRight ? null : { field: 'targetKg', empty: false }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function setupProblemText(
  step: keyof typeof SETUP_FIELDS,
  draft: SetupDraft,
  { t, fmt, user }: Pick<App, 't' | 'fmt' | 'user'>,
): string | undefined {
  const isImperial = user.unitSystem === 'imperial'
  if (step !== 'target') return t('setup.range.error', rangeText(SETUP_FIELDS[step], isImperial))
  const { goal, weightKg, targetKg, heightCm } = draft
  if (targetKg === null || weightKg === null) return undefined
  const { min, max } = bodyRanges().weightKg
  if (targetKg < min || targetKg > max) return t('setup.range.error', rangeText('weightKg', isImperial))
  if (heightCm && isTooLight(draft)) return t('goal.weight.least.error', { v: energyLeastWeight(heightCm, fmt) })
  const isLosing = goal === 'lose'
  const nearest = fmt.weightValue(isLosing ? weightKg - PACE.sameKg : weightKg + PACE.sameKg) * 10
  const shown = (isLosing ? Math.floor(nearest) : Math.ceil(nearest)) / 10
  return t(isLosing ? 'goal.most.error' : 'goal.least.error', {
    v: `${fmt.num(shown, 1)} ${fmt.weightUnit}`,
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isTooLight({ goal, targetKg, heightCm }: SetupDraft): boolean {
  return !!goal && !!heightCm && isTooLightToLose({ kind: goal, targetKg }, heightCm)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rangeText(field: 'birthYear' | 'heightCm' | 'weightKg', isImperial: boolean): { min: string; max: string } {
  const { min, max } = bodyRanges()[field]
  if (field === 'heightCm') {
    return { min: isImperial ? heightText(min, true) : `${min}`, max: heightText(max, isImperial) }
  }
  if (field === 'birthYear') return { min: `${min}`, max: `${max}` }
  return isImperial
    ? { min: `${Math.round(kgToLb(min))}`, max: `${Math.round(kgToLb(max))} lb` }
    : { min: `${min}`, max: `${max} kg` }
}
