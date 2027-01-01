import type { FoodSnapshot, Serving } from '@/shared/schemas/foods/food'
import type { EntryInput } from '@/shared/schemas/diary/diaryEntries'
import type { NormalizedFood } from '@/backend/schemas/foods/normalizedFood'
import { cleanNutrients } from '@/shared/calculations/nutrients/nutrientMap'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface CatalogueFood extends Pick<
  NormalizedFood,
  | 'source'
  | 'sourceId'
  | 'name'
  | 'brand'
  | 'basisUnit'
  | 'nutrients'
  | 'nutrientFlags'
  | 'density'
  | 'servings'
  | 'defaultServingId'
  | 'packageQuantity'
  | 'packageUnit'
  | 'attribution'
  | 'icon'
> {
  id: string
  license: string | null
  updatedAt: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Typed = NonNullable<EntryInput['custom']>

type Loose = NonNullable<EntryInput['snapshot']>

type Known = Pick<FoodSnapshot, 'source' | 'name' | 'basisUnit' | 'nutrients'> & Partial<FoodSnapshot>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function snapshotOfFood(food: CatalogueFood): FoodSnapshot {
  const { source, sourceId, name, brand, basisUnit, nutrients, density, servings, defaultServingId, license } = food
  const { packageQuantity: quantity, packageUnit: unit, attribution, icon } = food
  const same = { source, sourceId, name, brand, basisUnit, nutrients, density, servings, defaultServingId, license }
  return snapshotOf({
    ...same,
    attribution,
    icon,
    foodId: food.id,
    flags: food.nutrientFlags,
    packageQuantity: quantity && unit ? { quantity, unit } : null,
    capturedFrom: food.updatedAt,
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function looseSnapshot({
  nutrients,
  sourceId = null,
  brand = null,
  imageUrl,
  icon,
  ...food
}: Loose): FoodSnapshot {
  const { defaultServingId = null, license = null, attribution = null } = food
  const known = { ...food, sourceId, brand, defaultServingId, license, attribution }
  return snapshotOf({
    ...known,
    nutrients: cleanNutrients(nutrients),
    ...(imageUrl && { imageUrl }),
    ...(icon && { icon }),
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function quickSnapshot({ name, nutrients, imageUrl, icon }: Typed): FoodSnapshot {
  const whole: Serving = { id: 'entry', label: 'portion', quantity: 1, unit: 'serving' }
  return snapshotOf({
    name,
    nutrients: cleanNutrients(nutrients),
    source: 'custom',
    basisUnit: whole.unit,
    servings: [whole],
    defaultServingId: whole.id,
    ...(imageUrl && { imageUrl }),
    ...(icon && { icon }),
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function snapshotOf(known: Known): FoodSnapshot {
  return {
    foodId: null,
    sourceId: null,
    brand: null,
    flags: {},
    density: null,
    servings: [],
    defaultServingId: null,
    packageQuantity: null,
    license: null,
    attribution: null,
    capturedFrom: null,
    ...known,
  }
}
