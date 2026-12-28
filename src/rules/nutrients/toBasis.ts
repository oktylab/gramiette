import { ConversionError } from '@/core/ConversionError'
import type { FoodSnapshot, Portion } from '@/domain/food'
import { type Measured, portionSize } from '@/rules/foods/portionSize'

// What has to be known of a food to work out an amount of it. A snapshot has all of it.
export type NutritionBasis = Pick<FoodSnapshot, 'basisUnit' | 'nutrients'> &
  Partial<Pick<FoodSnapshot, 'flags' | 'density' | 'servings' | 'defaultServingId' | 'packageQuantity'>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// An amount in the unit the nutrients of the food are given for: grams, millilitres or servings.
export function resolveToBasis(food: NutritionBasis, portion: Portion): number {
  const found = tryToBasis(food, portion)
  if (found instanceof ConversionError) throw found
  return found
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same for whoever has something else to do when it cannot be told: the refusal is the answer.
export function tryToBasis(food: NutritionBasis, { amount, unit }: Portion): number | ConversionError {
  if (!Number.isFinite(amount) || amount <= 0)
    return new ConversionError('invalid_amount', 'Amount must be a positive number')
  const size = portionSize(food, { amount, unit: unit === 'serving' ? usualServing(food) : unit })
  if (!size) return unknownSize(unit)
  if (size.unit === food.basisUnit) return size.quantity
  if (size.unit === 'serving') return new ConversionError('serving_basis', 'Serving has no weight')
  return food.basisUnit === 'serving' ? inServings(food, size) : byDensity(food, size)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function usualServing({ servings = [], defaultServingId }: NutritionBasis): string {
  const usual = servings.find(({ id }) => id === defaultServingId) ?? servings[0]
  return `serving:${usual?.id ?? ''}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function unknownSize(unit: string): ConversionError {
  if (unit === 'package') return new ConversionError('no_serving', 'Package size unknown')
  if (unit.startsWith('serving')) return new ConversionError('no_serving', 'This food has no serving size defined')
  return new ConversionError('unknown_unit', `Unknown unit "${unit}"`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Grams of what is stated by volume, or the other way round.
function byDensity({ basisUnit, density }: NutritionBasis, { quantity, unit }: Measured): number | ConversionError {
  if (density && density > 0) return unit === 'ml' ? quantity * density : quantity / density
  const by = basisUnit === 'g' ? 'weight' : 'volume'
  return new ConversionError('needs_density', `Density unknown: log this food by ${by}`)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inServings({ servings = [] }: NutritionBasis, { quantity, unit }: Measured): number | ConversionError {
  const weighed = servings.find((serving) => serving.unit === unit && serving.quantity > 0)
  return weighed
    ? quantity / weighed.quantity
    : new ConversionError('serving_basis', 'Label states nutrients per serving only: log servings')
}
