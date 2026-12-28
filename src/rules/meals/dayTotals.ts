import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { NUTRIENT_CODES } from '@/domain/nutrients'
import { type NutrientTotals, sumNutrients } from '@/rules/nutrients/sumNutrients'

export interface Counted {
  nutrients: NutrientMap
  nutrientFlags: NutrientFlags
}

export const totalsOf = (list: Counted[]): NutrientTotals =>
  sumNutrients(list.map(({ nutrients, nutrientFlags }) => ({ nutrients, flags: nutrientFlags })))

// The flags stay those of the food: a supplement that says nothing about carbohydrate leaves no gap in the day.
export function withSupplements(food: NutrientTotals, supplements: NutrientTotals): NutrientTotals {
  const totals = { ...food.totals }
  for (const code of NUTRIENT_CODES) {
    const more = supplements.totals[code]
    if (more !== undefined) totals[code] = (totals[code] ?? 0) + more
  }
  return { ...food, totals }
}
