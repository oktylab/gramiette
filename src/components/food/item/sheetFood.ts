import type { Portion } from '@/domain/food'
import type { FoodIcon } from '@/domain/foodIcons'
import type { T } from '@/i18n'
import type { Food } from '@/contracts/foods'
import { foodIcon } from '@/rules/foods/foodIcon'
import { recipeBasis } from '@/rules/meals/computeRecipe'
import type { NutritionBasis } from '@/rules/nutrients/toBasis'
import type { ListedFood, RecipeDto } from './items'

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

// What the food sheet shows, whatever it came from.
export interface SheetFood extends Partial<MoreOfFood> {
  foodId: string | null
  recipeId?: string | null
  name: string
  brand: string | null
  icon: FoodIcon
  /** of a food its table, or else what it is: a recipe, a drink */
  source: string
  license: string | null
  attribution: string | null
  basis: NutritionBasis
  /** as it was logged last time: the sheet starts there */
  last?: Portion | null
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

type Logged = Pick<RecipeDto['ingredients'][number], 'foodId' | 'recipeId' | 'snapshot'> & { name: string } & Pick<
    Partial<SheetFood>,
    'brand' | 'imageUrl' | 'imageLicense' | 'icon'
  >

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From the copy of the food that an entry or a recipe keeps.
export function sheetFoodFromEntry(logged: Logged): SheetFood {
  const { foodId, recipeId, name, brand = null, imageLicense, snapshot } = logged
  const { source, license, attribution } = snapshot
  const { imageUrl = snapshot.imageUrl, icon = snapshot.icon ?? foodIcon(name) } = logged
  return { foodId, recipeId, name, brand, source, basis: snapshot, license, attribution, imageUrl, imageLicense, icon }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Only for the numbers on the sheet: the engine works the entry out from the recipe itself.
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
