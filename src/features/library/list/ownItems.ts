import type { Item, ListedFood } from '@/components/food'
import type { ListedRecipe } from '@/contracts/recipes'
import { matches } from '@/domain/matches'

interface Own<Food, Recipe> {
  foods: Food[]
  recipes: Recipe[]
}

interface Row {
  item: Item
  /** with everything it is found by */
  words: string
  changedAt: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The person's own foods and recipes that the typed words find, the one changed last first.
export function ownItems({ foods, recipes }: Own<ListedFood, ListedRecipe>, query: string): Own<Item, Item> {
  const listed = (rows: Row[]): Item[] =>
    rows
      .filter(({ words }) => matches(words, query))
      .sort((a, b) => b.changedAt.localeCompare(a.changedAt))
      .map(({ item }) => item)
  return { foods: listed(foods.map(rowOfFood)), recipes: listed(recipes.map(rowOfRecipe)) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rowOfFood(food: ListedFood): Row {
  const { name, brand, updatedAt: changedAt } = food
  return { item: { kind: 'food', food }, words: `${name} ${brand ?? ''}`, changedAt }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rowOfRecipe(recipe: ListedRecipe): Row {
  const { name, updatedAt: changedAt } = recipe
  return { item: { kind: 'recipe', recipe }, words: name, changedAt }
}
