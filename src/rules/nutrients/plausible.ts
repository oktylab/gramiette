// Origin: OpenNutriTracker, GPL-3.0. The three rules about parts (its meal_nutriments_entity.dart).

import type { NutrientMap } from '@/domain/nutrients'

// Rounding on a label moves a value by this much, in g.
const SLACK_G = 1

// Lard has 902 kcal in 100 g, and 100 ml of any fat weighs less than 100 g.
const MOST_KCAL = 902

// 100 ml of a thick syrup weighs up to 145 g.
const HOLDS_G = { g: 100, ml: 145 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// For values per 100 g or per 100 ml: a part larger than its whole, or more than fits. What is not stated proves nothing.
export function looksImpossible(nutrients: NutrientMap, per: 'g' | 'ml'): boolean {
  const { energy = 0, protein = 0, fat = 0, carbohydrate = 0 } = nutrients
  if (energy > MOST_KCAL || protein + fat + carbohydrate > HOLDS_G[per] + SLACK_G) return true
  return isLarger(nutrients.sugars, nutrients.carbohydrate) || isLarger(nutrients.saturated_fat, nutrients.fat)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isLarger(part: number | undefined, whole: number | undefined): boolean {
  return part !== undefined && whole !== undefined && part > whole + SLACK_G
}
