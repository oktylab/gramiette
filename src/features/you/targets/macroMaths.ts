import { KCAL_PER_G, MACRO_CODES, type MacroCode } from '@/domain/macros'
import { roundTo } from '@/domain/numbers'
import type { MacroTargets } from '@/domain/targets'
import { splitMacros } from '@/rules/energy/targets'

// One number per macro: grams, or percent of the energy.
export type Macros = Record<MacroCode, number>

// g per kg of body weight
export interface PerKg {
  protein: number
  fat: number
}

export const SPLIT_IDS = ['balanced', 'highProtein', 'lowCarb', 'keto'] as const
export type SplitId = (typeof SPLIT_IDS)[number]

export const SPLITS: Record<SplitId, Macros> = {
  balanced: { protein: 25, carbohydrate: 45, fat: 30 },
  highProtein: { protein: 35, carbohydrate: 35, fat: 30 },
  lowCarb: { protein: 30, carbohydrate: 25, fat: 45 },
  keto: { protein: 25, carbohydrate: 5, fat: 70 },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function macroKcal({ protein = 0, carbohydrate = 0, fat = 0 }: MacroTargets): number {
  return protein * KCAL_PER_G.protein + carbohydrate * KCAL_PER_G.carbohydrate + fat * KCAL_PER_G.fat
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Each macro's percent of the energy; null while one of the four is missing.
export function sharesOf({ energy, protein, carbohydrate, fat }: MacroTargets): Macros | null {
  if (!energy || protein === undefined || carbohydrate === undefined || fat === undefined) return null
  const percent = (kcal: number): number => Math.round((kcal / energy) * 100)
  return {
    protein: percent(protein * KCAL_PER_G.protein),
    carbohydrate: percent(carbohydrate * KCAL_PER_G.carbohydrate),
    fat: percent(fat * KCAL_PER_G.fat),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Grams of whole numbers make shares a little beside the round ones.
export function splitOf(shares: Macros): SplitId | undefined {
  return SPLIT_IDS.find((id) => MACRO_CODES.every((macro) => Math.abs(SPLITS[id][macro] - shares[macro]) <= 1))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whole fives: nobody weighs to the gram.
export function gramsOf(energy: number, percent: Macros): Macros {
  const { protein = 0, carbohydrate = 0, fat = 0 } = splitMacros(energy, percent)
  return { protein: roundTo(protein, 5), carbohydrate: roundTo(carbohydrate, 5), fat }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function gramsPerKg(energy: number, kg: number, rates: PerKg): Macros {
  const protein = roundTo(rates.protein * kg, 5)
  const fat = roundTo(rates.fat * kg, 5)
  return {
    protein,
    fat,
    carbohydrate: roundTo(
      Math.max(0, energy - protein * KCAL_PER_G.protein - fat * KCAL_PER_G.fat) / KCAL_PER_G.carbohydrate,
      5,
    ),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fillWithCarbs(targets: MacroTargets): MacroTargets {
  const left = (targets.energy ?? 0) - macroKcal({ ...targets, carbohydrate: 0 })
  return { ...targets, carbohydrate: Math.round(Math.max(0, left) / 4) }
}
