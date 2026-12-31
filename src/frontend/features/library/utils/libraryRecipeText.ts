import { MACRO_CODES } from '@/shared/enums/nutrients'
import type { T } from '@/shared/i18n/language/translator'
import type { RecipeFood } from '@/shared/schemas/foods/foods'
import { nutrientsFor, type PortionNutrition } from '@/shared/calculations/nutrients/amounts'
import type { NutrientFlags, NutrientMap } from '@/shared/schemas/nutrients/nutrientMap'
import type { FoodAmountText } from '@/frontend/hooks/foods/amount/useFoodAmountText'
import { leastText } from '@/frontend/utils/format/formatAmountText'
import { sheetFoodFromFood } from '@/frontend/utils/foods/foodSheetFood'
import { tidyName } from '@/frontend/utils/format/formatFoodName'
import type { FormatFmt } from '@/frontend/utils/format/formatMakeFormat'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type LibraryRecipeShare = 'portion' | 'whole' | '100'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface RecipeWords {
  t: T
  fmt: FormatFmt
  amountText: FoodAmountText
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function recipeText(food: RecipeFood, { t, fmt, amountText }: RecipeWords): string {
  const { servings, ingredients, notes } = food.recipe
  const { nutrients, flags } = shareNutrition(food, 'portion')
  const foods = ingredients.map(
    (item) => `${amountText(item.snapshot, item.amount, item.unit)} ${tidyName(item.snapshot.name)}`,
  )
  const portion = t('library.perPortion.out', { sums: sumsText(nutrients, t, fmt, flags) })
  const written = notes ? ['', notes] : []
  return [food.name, t('library.portions', { n: fmt.num(servings) }), '', ...foods, '', portion, ...written].join('\n')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shareNutrition(food: RecipeFood, shown: LibraryRecipeShare): PortionNutrition {
  const portions = shown === 'whole' ? food.recipe.servings : 1
  const amount = shown === '100' ? { amount: 100, unit: 'g' } : { amount: portions, unit: 'serving' }
  return nutrientsFor(sheetFoodFromFood(food).basis, amount)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sumsText(nutrients: NutrientMap, t: T, fmt: FormatFmt, flags: NutrientFlags): string {
  const { energy } = nutrients
  const macros = MACRO_CODES.flatMap((code) => {
    const grams = nutrients[code]
    return grams === undefined
      ? []
      : [`${t(`nutrient.${code}`)} ${leastText(`${fmt.num(grams, 0)} g`, flags[code], t)}`]
  })
  return [...(energy === undefined ? [] : [leastText(fmt.energy(energy), flags.energy, t)]), ...macros].join(', ')
}
