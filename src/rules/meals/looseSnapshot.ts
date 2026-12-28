import type { FoodSnapshot, Serving } from '@/domain/food'
import { cleanNutrients } from '@/domain/nutrients'
import { snapshotOf } from '@/rules/foods/snapshot'

interface Typed {
  name: string
  nutrients: Record<string, number>
  imageUrl?: string | null | undefined
}

type Loose = Typed &
  Pick<FoodSnapshot, 'source' | 'basisUnit' | 'servings'> &
  Partial<Pick<FoodSnapshot, 'sourceId' | 'brand' | 'defaultServingId' | 'license' | 'attribution'>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The copy of values that belong to no stored food: a drink, an average meal.
export function looseSnapshot({ nutrients, sourceId = null, brand = null, imageUrl, ...food }: Loose): FoodSnapshot {
  const { defaultServingId = null, license = null, attribution = null } = food
  const known = { ...food, sourceId, brand, defaultServingId, license, attribution }
  return snapshotOf({ ...known, nutrients: cleanNutrients(nutrients), ...(imageUrl && { imageUrl }) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of numbers typed for a whole portion.
export function quickSnapshot({ name, nutrients, imageUrl }: Typed): FoodSnapshot {
  const whole: Serving = { id: 'entry', label: 'portion', quantity: 1, unit: 'serving' }
  return snapshotOf({
    name,
    nutrients: cleanNutrients(nutrients),
    source: 'custom',
    basisUnit: whole.unit,
    servings: [whole],
    defaultServingId: whole.id,
    ...(imageUrl && { imageUrl }),
  })
}
