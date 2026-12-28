import { clamp } from '@/domain/numbers'
import type { LifeStage, Sex } from '@/domain/person'

export interface ReferencePerson {
  sex: Sex
  age: number
  lifeStage?: LifeStage | null
  /** for limits per kg (caffeine under 18); unknown = the reference weight for the age */
  weightKg?: number | null
  /** what they burn a day, for the values set per unit of energy; unknown = the energy of the EU label */
  energyKcal?: number | null
}

export interface Facts {
  sex: Sex | null
  calcAs: 'male' | 'female' | null
  birthYear: number | null
  lifeStage?: LifeStage | null
}

// The tables start at 14 years; who told no birth year is taken for an adult.
const YOUNGEST = 14
const OLDEST = 100
const ADULT = 30

// "Other" may pick which set to calculate with (their body, their call); without a pick it is the average of both.
export function referencePerson(
  { sex, calcAs, birthYear, lifeStage }: Facts,
  year = new Date().getFullYear(),
): { sex: Sex; age: number; lifeStage: LifeStage } {
  const told = sex ?? 'other'
  return {
    sex: told === 'other' && calcAs ? calcAs : told,
    age: birthYear ? clamp(year - birthYear, YOUNGEST, OLDEST) : ADULT,
    lifeStage: lifeStage ?? 'none',
  }
}
