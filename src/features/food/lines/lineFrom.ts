import { type RecipeDto, sheetFoodFromEntry } from '@/components/food'
import { unpackedAmount } from '@/rules/meals/unpackedAmount'
import type { Line } from './line'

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
