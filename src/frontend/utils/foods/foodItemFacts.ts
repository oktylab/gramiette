import type { NutritionBasis, Portion, Recipe } from '@/shared/schemas/foods/food'
import type { MyServing } from '@/shared/schemas/foods/servings'
import type { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import type { T } from '@/shared/i18n/language/translator'
import { amountText } from '@/frontend/utils/format/formatAmountText'
import { foodName } from '@/frontend/utils/format/formatFoodName'
import { portionFor } from '@/frontend/utils/foods/foodPortions'
import { tryNutrients } from '@/shared/calculations/nutrients/amounts'
import { foodCount, type FoodItem } from './foodItem'
import { portionStillThere, withOwnPortions } from './foodOwnPortions'
import { sheetFoodFromFood } from './foodSheetFood'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface FoodItemFacts {
  name: string
  sub: string
  kcal: number | undefined
  isLeast: boolean
  protein: number | undefined
  isGuess: boolean
  portion: Portion | null
  basis?: NutritionBasis
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodReader {
  t: T
  num: (value: number) => string
  locale: string
  imperial: boolean
  last?: Portion | null
  own?: MyServing[] | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodItemFacts(food: FoodItem, reader: FoodReader): FoodItemFacts {
  const { t, own, imperial, locale } = reader
  const { recipe } = food
  const basis = withOwnPortions(sheetFoodFromFood(food).basis, food.id, own)
  const last = portionStillThere(reader.last ?? food.last, own)
  const portion = portionFor(basis, last, imperial)
  const size = recipe ? recipeSize(recipe, t) : amountText(portion, basis, reader)
  return {
    name: foodName(food, locale),
    sub: food.brand ? `${food.brand}, ${size}` : size,
    ...energyOf(tryNutrients(basis, portion)?.nutrients ?? {}, basis.flags),
    isGuess: !last && !recipe,
    portion,
    basis,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function recipeSize({ split, ingredients }: Recipe, t: T): string {
  return split ? foodCount(ingredients.length, t) : `1 ${t('food.portion')}`
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function energyOf(
  { energy, protein }: NutrientMap,
  flags: NutrientFlags = {},
): Pick<FoodItemFacts, 'kcal' | 'protein' | 'isLeast'> {
  return { kcal: energy, protein, isLeast: flags.energy === 'partial' }
}
