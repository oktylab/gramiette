import type { NormalizedFood } from '@/domain/food'
import { NUTRIENT_CODES, type NutrientCode } from '@/domain/nutrients'

export interface FoodChange {
  code: NutrientCode
  before: number | null
  after: number | null
}
export interface FoodChanges {
  /** units: the values are now stated per another unit, so before and after do not compare */
  status: 'same' | 'changed' | 'units'
  changes: FoodChange[]
}
type Stated = Pick<NormalizedFood, 'nutrients' | 'basisUnit'>

const ROUNDING = 1e-6

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodChanges(food: Stated, now: Stated): FoodChanges {
  // saving keeps the values it has when the new record lost its energy
  if (food.nutrients.energy !== undefined && now.nutrients.energy === undefined) return { status: 'same', changes: [] }
  const changes = NUTRIENT_CODES.flatMap((code) => {
    const [before, after] = [food.nutrients[code] ?? null, now.nutrients[code] ?? null]
    return isSame(before, after) ? [] : [{ code, before, after }]
  })
  if (now.basisUnit !== food.basisUnit) return { status: 'units', changes }
  return { status: changes.length ? 'changed' : 'same', changes }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isSame(before: number | null, after: number | null): boolean {
  if (before === null || after === null) return before === after
  return Math.abs(after - before) <= ROUNDING * Math.max(before, after)
}
