import { unitOf } from '@/domain/nutrients'
import type { GuideItem } from './guideData'
import type { LimitsOf } from './overLimits'

export interface GuidePerson {
  age: number
  /** pregnant or breastfeeding */
  expecting: boolean
  weightKg: number | null
  limitsOf: LimitsOf
}

export type UsualDose = NonNullable<GuideItem['dose']>

export const ADULT = 18

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The usual dose, in real amounts when the weight is known and never above a limit. Nobody who has to ask first is given
// one to follow on their own.
export function usualDose({ dose, askInPregnancy, match }: GuideItem, who: GuidePerson): UsualDose | null {
  if (!dose || who.age < ADULT || (who.expecting && askInPregnancy)) return null
  const { weightKg, limitsOf } = who
  if (dose.perKg && !weightKg) return dose
  const most = mostOf(match.nutrients, dose, limitsOf)
  const amount = (told: number): number =>
    Math.min(dose.perKg && weightKg ? rounded(told * weightKg, dose.unit) : told, most)
  return { ...dose, min: amount(dose.min), max: amount(dose.max), perKg: false }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Only for an entry about one nutrient: of a blend nobody knows which limit is meant.
function mostOf([code, second]: GuideItem['match']['nutrients'], { unit, per }: UsualDose, limitsOf: LimitsOf): number {
  const limits = code && !second && unitOf(code) === unit ? limitsOf(code) : []
  return Math.min(Infinity, ...limits.flatMap(({ perDay, atOnce }) => [perDay, (per === 'use' && atOnce) || Infinity]))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// To half a gram, or to ten of the smaller units.
function rounded(amount: number, unit: UsualDose['unit']): number {
  return unit === 'g' ? Math.round(amount * 2) / 2 : Math.round(amount / 10) * 10
}
