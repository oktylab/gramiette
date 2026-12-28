import {
  type EntrySource,
  type Item,
  type ItemFacts,
  type SavedMeal,
  sheetFoodFromEntry,
  sheetFoodFromFood,
  sheetFoodFromRecipe,
} from '@/components/food'
import type { T } from '@/i18n'
import type { Line } from './line'

interface Found {
  key: string
  foundBy: EntrySource
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineFromItem(item: Item, { name, portion, guess, basis }: ItemFacts, found: Found, t: T): Line {
  const line = { ...found, name, amount: portion ?? { amount: 1, unit: 'serving' }, isGuess: guess }
  if (item.kind === 'meal') return { ...line, food: null, meal: item.meal }
  if (item.kind === 'recipe') return { ...line, food: sheetFoodFromRecipe(item.recipe, t) }
  const food = sheetFoodFromFood(item.food)
  return { ...line, food: { ...food, basis: basis ?? food.basis } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A saved meal taken apart, to log it a little different this time.
export function linesFromMeal({ items }: SavedMeal): Line[] {
  return items.map((item, index) => ({
    key: String(index),
    name: item.name,
    food: sheetFoodFromEntry({ ...item, brand: item.snapshot.brand }),
    amount: { amount: item.amount, unit: item.unit },
    isGuess: false,
    foundBy: 'saved_meal',
  }))
}
