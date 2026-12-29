import { entryCall, type LogCall, type NewEntry, type SheetFood, splitCall, type Where } from '@/components/food'
import type { Line } from './line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What the engine needs to know the food again: its id, or its own copy when it was deleted.
export function foodRef(food: SheetFood): Pick<NewEntry, 'foodId' | 'recipeId' | 'snapshot'> {
  const { recipeId, foodId, name, brand, source, license, attribution, imageUrl } = food
  if (recipeId) return { recipeId }
  if (foodId) return { foodId }
  const { basisUnit, nutrients, servings, defaultServingId } = food.basis
  return {
    snapshot: { name, brand, source, basisUnit, nutrients, servings, defaultServingId, license, attribution, imageUrl },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Nothing for a line without a food or an amount.
export function lineCalls(lines: Line[], at: Where): LogCall[] {
  return lines.flatMap(({ split, food, amount: { amount, unit }, isGuess, foundBy }) => {
    if (split) return [splitCall(split.id, at)]
    if (!food || !amount) return []
    const sourceKind = food.recipeId ? 'recipe' : foundBy
    const place = { date: at.date, mealSlot: at.meal }
    return [entryCall({ ...place, amount, unit, estimated: isGuess, sourceKind, ...foodRef(food) })]
  })
}
