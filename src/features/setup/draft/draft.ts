import { ASKED } from '@/config/body'
import type { User } from '@/contracts/profile'
import type { GoalKind, OwnPace, PaceChoice } from '@/domain/goals'
import { tenths } from '@/domain/numbers'
import type { Everyday, Sex } from '@/domain/person'
import type { UnitSystem } from '@/domain/units'
import type { Step } from '@/features/setup/steps/useSteps'
import { isMoving, isTooLightToLose, kindFor, leastHealthyKg } from '@/rules/energy/plan/goal'
import { choiceOf, ownOf, type SavedGoal } from '@/rules/energy/plan/ownPace'

const TRAINING_DAYS = 3

const AGE = 30

const HEIGHT_CM = 170

const WEIGHT_KG = 70

const LESS = 0.93

const MORE = 1.05

export interface Draft {
  sex: Sex | null
  calcAs: 'male' | 'female' | null
  birthYear: number | null
  heightCm: number | null
  weightKg: number | null
  everyday: Everyday | null
  trainingDays: number
  activityFactor: number | null
  goal: GoalKind | null
  pace: PaceChoice | null
  own: OwnPace | null
  typed: OwnPace | null
  targetKg: number | null
  stored: SavedGoal | null
  unitSystem: UnitSystem
}

export type Known = Pick<User, 'measuredRestingKcal' | 'lifeStage' | 'settings'>

export type SetDraft = (change: Partial<Draft>) => void

export type BodyField = 'sex' | 'birthYear' | 'heightCm' | 'weightKg'

export interface Problem {
  field: BodyField | 'targetKg'
  empty: boolean
}

interface Range {
  min: number
  max: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bodyRanges(): Record<'birthYear' | 'heightCm' | 'weightKg', Range> {
  const year = new Date().getFullYear()
  const { age, heightCm, weightKg } = ASKED
  return {
    birthYear: { min: year - age.most, max: year - age.least },
    heightCm: { min: heightCm.least, max: heightCm.most },
    weightKg: { min: weightKg.least, max: weightKg.most },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function answersOf(
  user: Pick<
    User,
    'sex' | 'calcAs' | 'birthYear' | 'heightCm' | 'everyday' | 'trainingDays' | 'activityFactor' | 'unitSystem'
  >,
  weightKg: number | null,
  stored: SavedGoal | null,
  given: Partial<Draft>,
): Draft {
  const { sex, calcAs, birthYear, heightCm, everyday, trainingDays, activityFactor, unitSystem } = user
  return {
    sex,
    calcAs,
    birthYear,
    heightCm,
    weightKg,
    everyday,
    trainingDays: trainingDays ?? TRAINING_DAYS,
    activityFactor,
    goal: stored?.kind ?? null,
    pace: null,
    own: null,
    typed: stored && choiceOf(stored) === 'custom' ? ownOf(stored) : null,
    targetKg: stored?.targetKg ?? null,
    stored,
    unitSystem,
    ...given,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bodyProblem(draft: Draft): Problem | null {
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
export function withGoal(draft: Draft, goal: GoalKind): Partial<Draft> {
  const { weightKg, targetKg, stored } = draft
  const fits = (kg: number): boolean => weightKg !== null && kindFor(weightKg, kg, goal) === goal
  if (targetKg !== null && fits(targetKg)) return { goal, targetKg }
  const before = stored?.targetKg ?? null
  const isBack = before !== null && (stored?.kind === goal || fits(before))
  return { goal, targetKg: isBack ? before : null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withKind(draft: Draft, goal: GoalKind): Partial<Draft> {
  return goal === draft.goal ? {} : { ...withGoal(draft, goal), pace: null, own: null, typed: null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function goalProblem(draft: Draft): Problem | null {
  const { goal, weightKg, targetKg } = draft
  if (!goal || !isMoving(goal) || weightKg === null || targetKg === null) return null
  const { min, max } = bodyRanges().weightKg
  const isRight = targetKg >= min && targetKg <= max && kindFor(weightKg, targetKg, goal) === goal
  if (isRight && isTooLight(draft)) return { field: 'targetKg', empty: false }
  return isRight ? null : { field: 'targetKg', empty: false }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isTooLight({ goal, targetKg, heightCm }: Pick<Draft, 'goal' | 'targetKg' | 'heightCm'>): boolean {
  return !!goal && !!heightCm && isTooLightToLose({ kind: goal, targetKg }, heightCm)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function startOf(step: Step, draft: Draft): Partial<Draft> {
  const { birthYear, heightCm, weightKg, targetKg } = draft
  if (step === 'birth') return { birthYear: birthYear ?? new Date().getFullYear() - AGE }
  if (step === 'height') return { heightCm: heightCm ?? HEIGHT_CM }
  if (step === 'weight') return { weightKg: weightKg ?? WEIGHT_KG }
  if (step === 'target') return { targetKg: targetKg ?? goalWeight(draft) }
  return {}
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function goalWeight({ goal, weightKg, heightCm }: Draft): number {
  const now = weightKg ?? WEIGHT_KG
  if (goal === 'gain') return Math.round(now * MORE)
  return tenths(Math.min(now - 1, Math.max(Math.round(now * LESS), Math.ceil(leastHealthyKg(heightCm ?? HEIGHT_CM)))))
}
