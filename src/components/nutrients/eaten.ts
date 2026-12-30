import type { NutrientCode, NutrientFlags, NutrientMap } from '@/domain/nutrients'

export interface Eaten {
  totals: NutrientMap
  flags: NutrientFlags
  count: number
}

export function isUnknown({ totals, count }: Eaten, code: NutrientCode): boolean {
  return count > 0 && totals[code] === undefined
}
