import type { MacroTargets } from './targets'

// What the formulas need to know about a person before they say anything.
export const FACTS = ['sex', 'birthYear', 'heightCm', 'weight'] as const
export type Fact = (typeof FACTS)[number]

export const RESTING_FORMULAS = ['mifflin', 'tenhaaf', 'harris', 'cunningham', 'katch'] as const
export type RestingFormula = (typeof RESTING_FORMULAS)[number]

export const BODY_FAT_SOURCES = ['measured', 'tape', 'waist', 'bmi'] as const
export type BodyFatSource = (typeof BODY_FAT_SOURCES)[number]

// Reasons not to eat below what the body burns, whatever the goal says.
export const DEFICIT_BLOCKS = ['pregnant', 'minor', 'underweight'] as const
export type DeficitBlock = (typeof DEFICIT_BLOCKS)[number]

export const PLAN_LIMITS = [
  // no plan goes past it: a diet with less food belongs in medical care
  'least',
  // these hold only a goal without a pace of its own, as one in an older database; any other goes past them with a warning
  'floor',
  'share',
  'fatSupply',
] as const
export type PlanLimit = (typeof PLAN_LIMITS)[number]

// What a plan goes past with a word, the most telling first.
export const PLAN_WARNINGS = [
  // under the calories below which the person wants to be warned
  'floor',
  // faster than muscle likes, or than muscle can grow
  'pace',
  // a deficit larger than the person wants without a warning
  'share',
  // more than the body fat can hand over in a day
  'fatSupply',
] as const

export interface PlanWarning {
  by: (typeof PLAN_WARNINGS)[number]
  /** where it begins: kcal a day for the floor and the fat, a share of the burn, % of body weight a week */
  at: number
}

export const VERDICTS = [
  // not enough data to say anything
  'learning',
  // the first weeks of a goal, in which water hides what tissue does
  'settling',
  // the scale stands still while water, almost surely, hides that tissue goes the right way
  'water',
  // the plan works, or the difference is smaller than the doubt
  'onTrack',
  'eatLess',
  'eatMore',
  // losing faster than muscle likes
  'tooFast',
  'reached',
] as const
export type Verdict = (typeof VERDICTS)[number]

// Why the proposed energy is what it is.
export const REASONS = [
  // what the goal asks for, in full
  'plan',
  // a safety limit decides, and the plan says which
  'limit',
  // a step towards the plan, because the burn is not sure enough for all of it
  'step',
  // the target stays for now, and the verdict says why
  'keep',
] as const
export type Reason = (typeof REASONS)[number]

// Worth a word even when the calories stay.
export const ADVICE_NOTES = [
  ...PLAN_LIMITS,
  ...DEFICIT_BLOCKS,
  // lean, and little left for the body after training
  'lowEnergy',
  // a large deficit costs muscle in someone who trains
  'bigDeficit',
  // the burn that comes out of the log is lower than this body can have, so the log misses food
  'logShort',
  'fewDays',
  'fewWeighIns',
  'longDiet',
] as const
export type AdviceNote = (typeof ADVICE_NOTES)[number]

export const DECISIONS = ['accepted', 'edited', 'skipped'] as const

// What the person was told and what they decided. The numbers stay those of that day, whatever later versions would say.
export interface CheckInRecord {
  /** raised when the estimate itself changes */
  modelVersion: number
  // kcal a day, and one standard deviation of it
  expenditure: number
  expenditureSd: number
  // the weight in two: the body, and the water that comes and goes
  tissueKg: number | null
  waterKg: number | null
  kgPerWeek: number | null
  /** one that a later version dropped stays as it was */
  verdict: string
  basis: Record<string, unknown>
  status: (typeof DECISIONS)[number]
  previous: MacroTargets
  proposed: MacroTargets
  /** none after a skip */
  applied: MacroTargets | null
}

// What the equations for the energy at rest are made of.
export const RESTING_FIGURES = ['weightKg', 'heightCm', 'age', 'leanKg'] as const
export type RestingFigure = (typeof RESTING_FIGURES)[number]

export interface RestingTerm {
  of: RestingFigure
  factor: number
  value: number
}
