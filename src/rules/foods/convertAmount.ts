import { tenths } from '@/domain/numbers'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import { portionSize } from './portionSize'

interface Change {
  amount: number | null
  from: string
  to: string
  imperial: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Another unit keeps the quantity: 1 cup of milk stays 249 g and does not become 1 g. Units that nothing relates, such as
// grams of a drink without a density, start at an amount that is usual for the new one.
export function convertAmount(food: NutritionBasis, { amount, from, to, imperial }: Change): number {
  const had = amount ? portionSize(food, { amount, unit: from }) : null
  const one = portionSize(food, { amount: 1, unit: to })
  if (!had || !one) return usualAmount(to, imperial)
  if (had.unit === one.unit) return asTyped(had.quantity / one.quantity, to)
  if (had.unit === 'serving' || one.unit === 'serving' || !food.density) return usualAmount(to, imperial)
  const quantity = had.unit === 'g' ? had.quantity / food.density : had.quantity * food.density
  return asTyped(quantity / one.quantity, to)
}

type Kind = 'counted' | 'small' | 'large' | 'other'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kindOf(unit: string): Kind {
  if (unit === 'package' || unit.startsWith('serving:')) return 'counted'
  if (unit === 'g' || unit === 'ml') return 'small'
  return unit === 'kg' || unit === 'l' ? 'large' : 'other'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a person would type: whole grams, quarters of a serving, one decimal for the rest.
function asTyped(amount: number, unit: string): number {
  const kind = kindOf(unit)
  if (kind === 'counted') return Math.max(1, Math.round(amount * 4)) / 4
  return kind === 'small' ? Math.max(1, Math.round(amount)) : Math.max(0.1, tenths(amount))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function usualAmount(unit: string, imperial: boolean): number {
  const isOunce = unit === 'oz' || unit === 'fl_oz'
  return { counted: 1, small: 100, large: 0.1, other: imperial || isOunce ? 4 : 1 }[kindOf(unit)]
}
