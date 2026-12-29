import {
  type EntrySource,
  type Item,
  type ItemFacts,
  type RecipeDto,
  sheetFoodFromEntry,
  sheetFoodFromFood,
  sheetFoodFromRecipe,
} from '@/components/food'
import type { T } from '@/i18n'
import { unpackedAmount } from '@/rules/meals/unpackedAmount'
import type { Line } from './line'

interface Found {
  key: string
  foundBy: EntrySource
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineFromItem(item: Item, { name, portion, guess, basis }: ItemFacts, found: Found, t: T): Line {
  const line = { ...found, name, amount: portion ?? { amount: 1, unit: 'serving' }, isGuess: guess }
  if (item.kind === 'recipe' && item.recipe.split) return { ...line, food: null, split: item.recipe }
  if (item.kind === 'recipe') return { ...line, food: sheetFoodFromRecipe(item.recipe, t) }
  const food = sheetFoodFromFood(item.food)
  return { ...line, food: { ...food, basis: basis ?? food.basis } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One portion of a recipe taken apart, to log it a little different this time.
export function linesFromRecipe({ ingredients, servings }: RecipeDto): Line[] {
  return ingredients.map(({ snapshot, amount, unit, ...ids }, index) => ({
    key: String(index),
    name: snapshot.name,
    food: sheetFoodFromEntry({ ...ids, snapshot, name: snapshot.name, brand: snapshot.brand }),
    amount: { amount: unpackedAmount(amount, 1 / servings), unit },
    isGuess: false,
    foundBy: 'recipe',
  }))
}
