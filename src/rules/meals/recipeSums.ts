import { ConversionError } from '@/core/errors'
import type { FoodAmount } from '@/domain/entries'
import type { FoodSnapshot, NutritionBasis, Portion } from '@/domain/food'
import type { FoodIcon } from '@/domain/foodIcons'
import { sum } from '@/domain/numbers'
import { mapNutrients, type NutrientFlags, type NutrientMap } from '@/domain/nutrients'
import { equivalentAmount, gramsOf, tryToBasis } from '@/rules/foods/measure'
import { snapshotOf } from '@/rules/foods/snapshot'
import { nutrientsFor, type NutrientTotals, scaleNutrients, sumNutrients } from '@/rules/nutrients/amounts'

const DIGITS = 4

interface Ingredient extends Portion {
  food: NutritionBasis
}

export interface RecipeSums {
  total: NutrientMap
  perServing: NutrientMap
  flags: NutrientFlags
  missing: NutrientTotals['missing']
  rawWeightG: number | null
  weightG: number | null
}

interface Recipe {
  id: string
  name: string
  servings: number
  cookedWeightG: number | null
  updatedAt: Date
  icon?: FoodIcon | null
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
    flags: mapNutrients(totals, (_, code) => (flags[code] === 'partial' ? 'partial' : 'calculated')),
    missing,
    rawWeightG,
    weightG: cookedWeightG || rawWeightG,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recipeNutrition(
  recipe: { servings: number; cookedWeightG: number | null },
  ingredients: FoodAmount[],
): RecipeSums {
  return computeRecipe(
    ingredients.map(({ snapshot: food, amount, unit }) => ({ food, amount, unit })),
    recipe,
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recipeShare(eaten: FoodAmount, recipe: { servings: number; weightG: number | null }): number {
  const { snapshot } = eaten
  const amount = equivalentAmount(snapshot, eaten)
  if (amount && recipe.weightG) return amount.quantity / recipe.weightG
  const portion = equivalentAmount(snapshot, { amount: 1, unit: 'serving' })
  const portions = amount && portion ? amount.quantity / portion.quantity : eaten.amount
  return portions / recipe.servings
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recipeSnapshot(recipe: Recipe, ingredients: FoodAmount[]): FoodSnapshot {
  const { id, name, servings, updatedAt, icon } = recipe
  return snapshotOf({
    ...recipeBasis(recipeNutrition(recipe, ingredients), servings),
    name,
    source: 'recipe',
    sourceId: id,
    recipeId: id,
    attribution: 'Recipe calculated from its ingredients',
    capturedFrom: updatedAt.toISOString(),
    ...(icon && { icon }),
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function refit({ snapshot, amount, unit }: FoodAmount, next: FoodSnapshot): Portion {
  const found = tryToBasis(next, { amount, unit })
  if (typeof found === 'number') return { amount, unit }
  const eaten = equivalentAmount(snapshot, { amount, unit })
  const portion = equivalentAmount(snapshot, { amount: 1, unit: 'serving' })
  if (!eaten || !portion) throw found
  return { amount: eaten.quantity / portion.quantity, unit: 'serving' }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function unpackedAmount(amount: number, share: number): number {
  if (share === 1) return amount
  return Number((amount * share).toPrecision(DIGITS))
}
