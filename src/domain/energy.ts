import { z } from 'zod'
import type { MacroTargets } from './targets'

export const FACTS = ['sex', 'birthYear', 'heightCm', 'weight'] as const

export type Fact = (typeof FACTS)[number]

export const RESTING_FORMULAS = ['mifflin', 'tenhaaf', 'harris', 'cunningham', 'katch'] as const

export type RestingFormula = (typeof RESTING_FORMULAS)[number]

export const BODY_FAT_SOURCES = ['measured', 'tape', 'waist', 'bmi'] as const

export type BodyFatSource = (typeof BODY_FAT_SOURCES)[number]

export const DEFICIT_BLOCKS = ['pregnant', 'minor', 'underweight'] as const

export type DeficitBlock = (typeof DEFICIT_BLOCKS)[number]

export const PLAN_LIMITS = ['least', 'floor', 'share', 'fatSupply'] as const

export type PlanLimit = (typeof PLAN_LIMITS)[number]

export const PlanWarning = z.object({ by: z.enum(['floor', 'pace', 'share', 'fatSupply']), at: z.number() })

export type PlanWarning = z.infer<typeof PlanWarning>

export const VERDICTS = [
  'learning',
  'settling',
  'water',
  'onTrack',
  'eatLess',
  'eatMore',
  'tooFast',
  'reached',
] as const

export type Verdict = (typeof VERDICTS)[number]

export const REASONS = ['plan', 'limit', 'step', 'keep'] as const

export type Reason = (typeof REASONS)[number]

export const ADVICE_NOTES = [
  ...PLAN_LIMITS,
  ...DEFICIT_BLOCKS,
  'lowEnergy',
  'bigDeficit',
  'logShort',
  'fewDays',
  'fewWeighIns',
] as const

export type AdviceNote = (typeof ADVICE_NOTES)[number]

export const DECISIONS = ['accepted', 'edited', 'skipped'] as const

export interface CheckInRecord {
  modelVersion: number
  expenditure: number
  expenditureSd: number
  tissueKg: number | null
  waterKg: number | null
  kgPerWeek: number | null
  verdict: string
  basis: Record<string, unknown>
  status: (typeof DECISIONS)[number]
  previous: MacroTargets
  proposed: MacroTargets
  applied: MacroTargets | null
}

export const RESTING_FIGURES = ['weightKg', 'heightCm', 'age', 'leanKg'] as const

export type RestingFigure = (typeof RESTING_FIGURES)[number]

export const RestingTerm = z.object({ of: z.enum(RESTING_FIGURES), factor: z.number(), value: z.number() })

export type RestingTerm = z.infer<typeof RestingTerm>
