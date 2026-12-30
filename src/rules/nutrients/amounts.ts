import type { NutritionBasis, Portion } from '@/domain/food'
import { sum } from '@/domain/numbers'
import {
  mapNutrients,
  NUTRIENT_CODES,
  type NutrientCode,
  type NutrientFlag,
  type NutrientFlags,
  type NutrientMap,
} from '@/domain/nutrients'
import { equivalentAmount, type Measured, resolveToBasis } from '@/rules/foods/measure'

export interface PortionNutrition {
  nutrients: NutrientMap
  flags: NutrientFlags
  equivalent: Measured | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nutrientsFor(food: NutritionBasis, portion: Portion): PortionNutrition {
  const amount = resolveToBasis(food, portion)
  return {
    nutrients: scaleNutrients(food.nutrients, food.basisUnit === 'serving' ? amount : amount / 100),
    flags: { ...food.flags },
    equivalent: equivalentAmount(food, portion),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function scaleNutrients(nutrients: NutrientMap, factor: number): NutrientMap {
  return mapNutrients(nutrients, (value) => value * factor)
}

export interface NutrientTotals {
  totals: NutrientMap
  flags: NutrientFlags
  missing: Partial<Record<NutrientCode, number>>
  count: number
}

interface Item {
  nutrients: NutrientMap
  flags?: NutrientFlags
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
function flagOfSum(flags: (NutrientFlag | undefined)[]): NutrientFlag | undefined {
  const inheritable = ['partial', 'estimated'] as const
  return inheritable.find((flag) => flags.includes(flag))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tryNutrients(basis: NutritionBasis, { amount, unit }: Amount): PortionNutrition | null {
  if (!amount) return null
  try {
    return nutrientsFor(basis, { amount, unit })
  } catch {
    return null
  }
}

export interface Amount {
  amount: number | null
  unit: string
}
