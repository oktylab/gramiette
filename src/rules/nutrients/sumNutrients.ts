import { sum } from '@/domain/numbers'
import {
  NUTRIENT_CODES,
  type NutrientCode,
  type NutrientFlag,
  type NutrientFlags,
  type NutrientMap,
} from '@/domain/nutrients'

export interface NutrientTotals {
  totals: NutrientMap
  flags: NutrientFlags
  /** how many of the items do not state a nutrient that another one does */
  missing: Partial<Record<NutrientCode, number>>
  count: number
}

interface Item {
  nutrients: NutrientMap
  flags?: NutrientFlags
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A nutrient that none of them states is left out, because nobody said that it is zero.
export function sumNutrients(items: readonly Item[]): NutrientTotals {
  const result: NutrientTotals = { totals: {}, flags: {}, missing: {}, count: items.length }
  for (const code of NUTRIENT_CODES) {
    const stated = items.flatMap(({ nutrients, flags }) => {
      const value = nutrients[code]
      return value === undefined ? [] : [{ value, flag: flags?.[code] }]
    })
    if (!stated.length) continue
    const silent = items.length - stated.length
    const flag = silent ? 'partial' : flagOfSum(stated.map((one) => one.flag))
    result.totals[code] = sum(stated.map((one) => one.value))
    if (silent) result.missing[code] = silent
    if (flag) result.flags[code] = flag
  }
  return result
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A sum with a part that is the least it can be, like a recipe one of whose foods says nothing, is a least itself.
function flagOfSum(flags: (NutrientFlag | undefined)[]): NutrientFlag | undefined {
  const inheritable = ['partial', 'estimated'] as const
  return inheritable.find((flag) => flags.includes(flag))
}
