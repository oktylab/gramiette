import type { FoodSnapshot, NormalizedFood } from '@/domain/food'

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
// The copy that a day, a meal or a recipe keeps for good, with null for what nobody knows of the food.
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
