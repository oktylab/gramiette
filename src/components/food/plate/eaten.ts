import type { NutrientCode, NutrientFlags, NutrientMap } from '@/domain/nutrients'

// What a day comes to, or a usual one.
export interface Eaten {
  totals: NutrientMap
  flags: NutrientFlags
  /** how many things it was */
  count: number
}

// There is food, and none of it says how much it has. That is not zero.
export function isUnknown({ totals, count }: Eaten, code: NutrientCode): boolean {
  return count > 0 && totals[code] === undefined
}
