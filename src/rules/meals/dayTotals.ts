import type { NutrientFlags, NutrientMap } from '@/domain/nutrients'
import { type NutrientTotals, sumNutrients } from '@/rules/nutrients/sumNutrients'

export interface Counted {
  nutrients: NutrientMap
  nutrientFlags: NutrientFlags
}

export const totalsOf = (list: Counted[]): NutrientTotals =>
  sumNutrients(list.map(({ nutrients, nutrientFlags }) => ({ nutrients, flags: nutrientFlags })))
