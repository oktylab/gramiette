import type { Food } from '@/contracts/foods'
import type { NutritionBasis, Portion } from '@/domain/food'
import type { FoodIcon } from '@/domain/foodIcons'
import type { T } from '@/i18n'
import { foodIcon } from '@/rules/foods/foodIcon'
import { recipeBasis } from '@/rules/meals/recipeSums'
import type { ListedFood, RecipeDto } from './item'
import type { Items } from './useItems'

type MoreOfFood = Pick<
  Food,
  | 'barcode'
  | 'countries'
  | 'sourceUrl'
  | 'imageUrl'
  | 'imageLicense'
  | 'qualityFlags'
  | 'scores'
  | 'names'
  | 'createdBy'
  | 'completeness'
  | 'ingredientsText'
>

export interface SheetFood extends Partial<MoreOfFood> {
  foodId: string | null
  recipeId?: string | null
  name: string
  brand: string | null
  icon: FoodIcon
  source: string
  license: string | null
  attribution: string | null
  basis: NutritionBasis
  last?: Portion | null
}

type Logged = Pick<RecipeDto['ingredients'][number], 'foodId' | 'recipeId' | 'snapshot'> & { name: string } & Pick<
    Partial<SheetFood>,
    'brand' | 'imageUrl' | 'imageLicense' | 'icon'
  >

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isForPrepared({ qualityFlags }: Pick<SheetFood, 'qualityFlags'>): boolean {
  return !!qualityFlags?.includes('prepared')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sheetFoodFromFood(food: ListedFood): SheetFood {
  const { id, last, nutrients, nutrientFlags, basisUnit, density, servings, defaultServingId, ...shown } = food
  const { packageQuantity: quantity, packageUnit: unit } = food
  const packageQuantity = quantity && unit ? { quantity, unit } : null
  return {
    ...shown,
    foodId: id,
    basis: { basisUnit, nutrients, flags: nutrientFlags, density, servings, defaultServingId, packageQuantity },
    last: last ? { amount: last.amount, unit: last.unit } : null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sheetFoodFromEntry(logged: Logged): SheetFood {
  const { foodId, recipeId, name, brand = null, imageLicense, snapshot } = logged
  const { source, license, attribution } = snapshot
  const { imageUrl = snapshot.imageUrl, icon = snapshot.icon ?? foodIcon(name) } = logged
  return { foodId, recipeId, name, brand, source, basis: snapshot, license, attribution, imageUrl, imageLicense, icon }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function sheetFoodFromRecipe({ id, name, icon, servings, nutrition }: RecipeDto, t: T): SheetFood {
  return {
    foodId: null,
    recipeId: id,
    name,
    brand: null,
    icon: icon ?? foodIcon(name),
    source: 'recipe',
    basis: recipeBasis(nutrition, servings, t('food.portion')),
    license: null,
    attribution: null,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withLast(food: ListedFood, { last }: Items): SheetFood {
  return { ...sheetFoodFromFood(food), last: food.last ?? last.get(food.id) ?? null }
}
