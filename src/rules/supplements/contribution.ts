import { isNutrientCode, type NutrientCode, type NutrientFlags, type NutrientMap } from '@/domain/nutrients'
import type { SnapshotLine } from '@/domain/supplements'

type Line = Pick<SnapshotLine, 'nutrientCode' | 'elementalAmount' | 'elementalSource' | 'amountBasis'>

interface Known {
  amount: number
  isCalculated: boolean
  /** a line for the nutrient itself, and not for a compound of it */
  isItself: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What some servings add to a day: only what the label states or its formula gives exactly.
export function supplementContribution(
  { ingredients }: { ingredients: Line[] },
  servings: number,
): { nutrients: NutrientMap; flags: NutrientFlags } {
  const byCode = new Map<NutrientCode, Known[]>()
  for (const { nutrientCode, elementalAmount: amount, elementalSource, amountBasis } of ingredients) {
    if (!nutrientCode || !isNutrientCode(nutrientCode) || amount === null) continue
    const line = { amount, isCalculated: elementalSource === 'calculated', isItself: amountBasis === 'nutrient' }
    byCode.set(nutrientCode, [...(byCode.get(nutrientCode) ?? []), line])
  }
  const nutrients: NutrientMap = {}
  const flags: NutrientFlags = {}
  for (const [code, lines] of byCode) {
    const stated = lines.filter(({ isCalculated }) => !isCalculated)
    nutrients[code] = servings * (stated.length ? totalOf(stated) : totalOf(lines.slice(0, 1)))
    if (!stated.length) flags[code] = 'calculated'
  }
  return { nutrients, flags }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A label may name a nutrient twice, and nothing is counted twice: of the lines for the nutrient itself the larger one is
// the total.
function totalOf([first, ...others]: Known[]): number {
  const totals = others.filter(({ isItself }) => isItself).map(({ amount }) => amount)
  return Math.max(first?.amount ?? 0, ...totals)
}
