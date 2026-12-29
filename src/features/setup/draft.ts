import { ASKED } from '@/config/body'
import type { User } from '@/contracts/profile'
import type { DeficitBlock } from '@/domain/energy'
import type { GoalKind, OwnPace, PaceChoice } from '@/domain/goals'
import type { Everyday, Sex } from '@/domain/person'
import type { UnitSystem } from '@/domain/units'
import { localISO } from '@/page/format/days'
import { trainingsAWeek } from '@/rules/energy/dayTargets'
import type { Person } from '@/rules/energy/burn'
import { deficitBlock, isMoving, isTooLightToLose, kindFor } from '@/rules/energy/goal'
import { asSaved, choiceOf, goalOn, goalWith, ownOf, paceAgain, type SavedGoal } from '@/rules/energy/ownPace'
import { suggest, type Suggestion } from '@/rules/energy/suggest'
import { burnOf, type Learnt } from './learnt'

// What the setup asks.
export interface Draft {
  sex: Sex | null
  /** with sex 'other': which formula, null is the average */
  calcAs: 'male' | 'female' | null
  birthYear: number | null
  heightCm: number | null
  weightKg: number | null
  everyday: Everyday | null
  trainingDays: number
  /** set by hand in the settings, in place of the two above */
  activityFactor: number | null
  goal: GoalKind | null
  /** null until one is chosen: that of the goal that runs, or the normal one */
  pace: PaceChoice | null
  /** the numbers of a custom pace */
  own: OwnPace | null
  /** the ones typed by hand, found again after a look at another pace */
  typed: OwnPace | null
  /** may stay empty */
  targetKg: number | null
  /** the goal that runs */
  stored: SavedGoal | null
  unitSystem: UnitSystem
}

// What the settings know and the setup does not ask.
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

const TRAINING_DAYS = 3

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a person can be, in years, cm and kg.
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
// The answers so far, over what is stored.
export function answersOf(
  user: Pick<
    User,
    | 'sex'
    | 'calcAs'
    | 'birthYear'
    | 'heightCm'
    | 'everyday'
    | 'trainingDays'
    | 'activityFactor'
    | 'settings'
    | 'unitSystem'
  >,
  weightKg: number | null,
  stored: SavedGoal | null,
  given: Partial<Draft>,
): Draft {
  const { sex, calcAs, birthYear, heightCm, everyday, activityFactor, unitSystem } = user
  return {
    sex,
    calcAs,
    birthYear,
    heightCm,
    weightKg,
    everyday,
    trainingDays: trainingsAWeek({ ...user, trainingDays: user.trainingDays ?? TRAINING_DAYS }),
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
// The first fact that is missing or cannot be.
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
// Why losing weight is not offered to this person.
export function blockOf(draft: Draft, known: Known): DeficitBlock | null {
  const person = personOf(draft, known)
  return person && deficitBlock(person)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Another goal keeps its weight while that lies on the same side; the stored one comes back with its own goal.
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
// What was chosen as a pace belongs to the goal it was chosen for.
export function withKind(draft: Draft, goal: GoalKind): Partial<Draft> {
  return goal === draft.goal ? {} : { ...withGoal(draft, goal), pace: null, own: null, typed: null }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A goal weight that cannot be, is too light to lose down to, or lies on the other side of the weight now. Only losing and gaining ask for one.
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
// What is saved. The goal that runs keeps its pace until another one is chosen.
export function goalOf(draft: Draft, today = localISO()): SavedGoal | null {
  const { goal: kind, pace, own, targetKg, weightKg, stored, unitSystem } = draft
  if (!kind || !weightKg) return null
  const again = (way: OwnPace | null): OwnPace | null => way && paceAgain(way, targetKg && targetKg - weightKg, today)
  const running = stored?.kind === kind ? asSaved(stored) : null
  if (running && pace === null)
    return { ...running, targetKg, ...(targetKg !== running.targetKg && again(ownOf(running))) }
  const isCustom = pace === 'custom'
  const goal = goalWith(isCustom ? 'normal' : (pace ?? 'normal'), { kind, targetKg }, weightKg, unitSystem)
  return isCustom ? { ...goal, pace, ...again(own) } : goal
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The targets of a day, once everything is answered.
export function resultOf(draft: Draft, known: Known, learnt?: Learnt | null): Suggestion | null {
  const today = localISO()
  const person = personOf(draft, known)
  const goal = goalOf(draft, today)
  if (!person || !draft.everyday || !goal) return null
  const { energyModel } = known.settings
  return suggest(person, goalOn(goal, today), energyModel, learnt ? burnOf(person, known, learnt) : undefined)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function personOf(draft: Draft, { measuredRestingKcal, lifeStage }: Known): Person | null {
  const { sex, calcAs, birthYear, heightCm, weightKg, everyday, trainingDays, activityFactor } = draft
  if (bodyProblem(draft) || !sex || !birthYear || !heightCm || !weightKg) return null
  return {
    sex,
    calcAs: sex === 'other' ? calcAs : null,
    age: new Date().getFullYear() - birthYear,
    heightCm,
    weightKg,
    everyday: everyday ?? 'sitting',
    trainingDays,
    activityFactor,
    measuredRestingKcal,
    lifeStage,
  }
}
