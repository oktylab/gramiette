import type { NutrientMap } from '@/domain/nutrients'
import { kjToKcal } from '@/domain/units'
import type { MacroCode } from '@/features/food/macros'

// What was typed off a menu; null: left empty.
export type QuickNumbers = Record<'energy' | MacroCode, number | null>

export const NO_NUMBERS: QuickNumbers = { energy: null, protein: null, carbohydrate: null, fat: null }

const KCAL_PER_G = { protein: 4, carbohydrate: 4, fat: 9 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// In kcal. Without one of its own it is worked out, but only from all three: a missing one is unknown and not zero.
export function quickEnergy({ energy, protein, carbohydrate, fat }: QuickNumbers, inKj: boolean): number | null {
  if (energy !== null) return inKj ? kjToKcal(energy) : energy
  if (protein === null || carbohydrate === null || fat === null) return null
  return protein * KCAL_PER_G.protein + carbohydrate * KCAL_PER_G.carbohydrate + fat * KCAL_PER_G.fat
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function quickNutrients(typed: QuickNumbers, inKj: boolean): NutrientMap {
  const { protein, carbohydrate, fat } = typed
  const energy = quickEnergy(typed, inKj)
  return {
    ...(energy !== null && { energy }),
    ...(protein !== null && { protein }),
    ...(carbohydrate !== null && { carbohydrate }),
    ...(fat !== null && { fat }),
  }
}
