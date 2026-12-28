import { ConversionError } from '@/core/ConversionError'
import type { Portion } from '@/domain/food'
import { sum } from '@/domain/numbers'
import { mapNutrients, type NutrientFlags, type NutrientMap } from '@/domain/nutrients'
import { gramsOf } from '@/rules/nutrients/equivalentAmount'
import { nutrientsFor, scaleNutrients } from '@/rules/nutrients/nutrientsFor'
import { type NutrientTotals, sumNutrients } from '@/rules/nutrients/sumNutrients'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'

interface Ingredient extends Portion {
  food: NutritionBasis
}

export interface RecipeSums {
  total: NutrientMap
  perServing: NutrientMap
  flags: NutrientFlags
  missing: NutrientTotals['missing']
  /** of the ingredients, null when that of one is not known */
  rawWeightG: number | null
  /** as cooked when the person weighed it, else raw */
  weightG: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function computeRecipe(
  ingredients: Ingredient[],
  { servings, cookedWeightG }: { servings: number; cookedWeightG?: number | null },
): RecipeSums {
  if (!(servings > 0)) throw new ConversionError('invalid_amount', 'Servings must be positive')
  const { totals, flags, missing } = sumNutrients(ingredients.map((one) => nutrientsFor(one.food, one)))
  const known = ingredients.map((one) => gramsOf(one.food, one)).filter((grams) => grams !== null)
  const rawWeightG = known.length === ingredients.length ? sum(known) : null
  return {
    total: totals,
    perServing: scaleNutrients(totals, 1 / servings),
    // no label states them, whatever the foods in it say of themselves
    flags: mapNutrients(totals, (_, code) => (flags[code] === 'partial' ? 'partial' : 'calculated')),
    missing,
    rawWeightG,
    weightG: cookedWeightG || rawWeightG,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The recipe as a food: by weight when that is known, else by the portion.
export function recipeBasis(
  { total, perServing, flags, weightG }: Pick<RecipeSums, 'total' | 'perServing' | 'flags' | 'weightG'>,
  servings: number,
  label = 'portion',
): Required<Omit<NutritionBasis, 'density' | 'packageQuantity'>> {
  const portion = weightG
    ? { id: 'portion', label, quantity: weightG / servings, unit: 'g' as const }
    : { id: 'portion', label, quantity: 1, unit: 'serving' as const }
  return {
    basisUnit: portion.unit,
    nutrients: weightG ? scaleNutrients(total, 100 / weightG) : perServing,
    flags,
    servings: [portion],
    defaultServingId: portion.id,
  }
}
