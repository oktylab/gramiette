import type { FoodSnapshot, NormalizedFood, Serving } from '@/domain/food'
import type { FoodIcon } from '@/domain/foodIcons'
import { cleanNutrients } from '@/domain/nutrients'

type Known = Pick<FoodSnapshot, 'source' | 'name' | 'basisUnit' | 'nutrients'> & Partial<FoodSnapshot>

interface CatalogueFood extends Pick<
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
  | 'license'
  | 'attribution'
  | 'icon'
> {
  id: string
  updatedAt: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function snapshotOf(known: Known): FoodSnapshot {
  return {
    foodId: null,
    recipeId: null,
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

interface Typed {
  name: string
  nutrients: Record<string, number>
  imageUrl?: string | null | undefined
  icon?: FoodIcon | null | undefined
}

type Loose = Typed &
  Pick<FoodSnapshot, 'source' | 'basisUnit' | 'servings'> &
  Partial<Pick<FoodSnapshot, 'sourceId' | 'brand' | 'defaultServingId' | 'license' | 'attribution'>>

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
