import { ConversionError } from '@/shared/core/errors'
import type { FoodSnapshot, NutritionBasis, Portion } from '@/shared/schemas/foods/food'
import { MASS_UNITS, VOLUME_UNITS } from '@/shared/config/system/units'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Measured {
  quantity: number
  unit: 'g' | 'ml'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type PortionSize = Measured | { quantity: number; unit: 'serving' }

type Packed = Partial<Pick<FoodSnapshot, 'servings' | 'packageQuantity'>>

export const isMassUnit = (unit: string): unit is keyof typeof MASS_UNITS => Object.hasOwn(MASS_UNITS, unit)

export const isVolumeUnit = (unit: string): unit is keyof typeof VOLUME_UNITS => Object.hasOwn(VOLUME_UNITS, unit)

export const isOwnPortion = (unit: string): boolean => unit.startsWith('serving:u-')

export const isMeasure = (label: string): boolean => /^\d+([.,]\d+)?\s*(g|gr|kg|mg|ml|cl|dl|l)?\.?$/i.test(label.trim())

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function portionSize({ servings = [], packageQuantity }: Packed, { amount, unit }: Portion): PortionSize | null {
  if (isMassUnit(unit)) return { quantity: amount * MASS_UNITS[unit], unit: 'g' }
  if (isVolumeUnit(unit)) return { quantity: amount * VOLUME_UNITS[unit], unit: 'ml' }
  const one = unit === 'package' ? packageQuantity : servings.find(({ id }) => unit === `serving:${id}`)
  return one ? { quantity: amount * one.quantity, unit: one.unit } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function equivalentAmount(food: NutritionBasis, portion: Portion): Measured | null {
  const amount = tryToBasis(food, portion)
  if (typeof amount !== 'number') return null
  if (food.basisUnit !== 'serving') return { quantity: amount, unit: food.basisUnit }
  const [one] = (food.servings ?? []).flatMap(({ quantity, unit }) => (unit === 'serving' ? [] : [{ quantity, unit }]))
  return one ? { quantity: amount * one.quantity, unit: one.unit } : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function gramsOf(food: NutritionBasis, portion: Portion): number | null {
  const { quantity, unit } = equivalentAmount(food, portion) ?? {}
  if (quantity === undefined || unit === 'g') return quantity ?? null
  return food.density ? quantity * food.density : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function resolveToBasis(food: NutritionBasis, portion: Portion): number {
  const found = tryToBasis(food, portion)
  if (found instanceof ConversionError) throw found
  return found
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
