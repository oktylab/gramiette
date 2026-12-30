import type { NutritionBasis, Portion } from '@/domain/food'
import { sameAmount } from '@/rules/foods/amountChoices'
import { defaultAmount } from '@/rules/foods/portions'

const MOST = 4

interface Known {
  used: Portion[]
  last?: Portion | null
  units: string[]
  imperial: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function amountChoices(basis: NutritionBasis, { used, last, units, imperial }: Known): Portion[] {
  const all = [
    ...used,
    ...(last ? [last] : []),
    ...ownPortions(basis),
    defaultAmount(basis, imperial),
    ...wholePack(basis, imperial),
    ...roundAmount(basis, imperial),
  ]
  return all.reduce<Portion[]>((kept, portion) => {
    const isNew = units.includes(portion.unit) && !kept.some((other) => sameAmount(basis, portion, other))
    return isNew && kept.length < MOST ? [...kept, portion] : kept
  }, [])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function ownPortions({ servings = [] }: NutritionBasis): Portion[] {
  return servings.filter(({ id }) => id.startsWith('u-')).map(({ id }) => ({ amount: 1, unit: `serving:${id}` }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wholePack({ packageQuantity: pack }: NutritionBasis, imperial: boolean): Portion[] {
  if (!pack) return []
  return [imperial ? { amount: 1, unit: 'package' } : { amount: Math.round(pack.quantity), unit: pack.unit }]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function roundAmount({ basisUnit }: NutritionBasis, imperial: boolean): Portion[] {
  if (basisUnit === 'serving') return []
  if (imperial) return [{ amount: 4, unit: basisUnit === 'ml' ? 'fl_oz' : 'oz' }]
  return [{ amount: 100, unit: basisUnit }]
}
