import type { Item, ListedFood } from '@/components/food'
import type { ListedRecipe } from '@/contracts/recipes'
import { matches } from '@/domain/matches'

export const SHOWS = ['all', 'foods', 'recipes'] as const
export const ORDERS = ['new', 'name'] as const

interface Own {
  foods: ListedFood[]
  recipes: ListedRecipe[]
}

interface Wanted {
  show: (typeof SHOWS)[number]
  order: (typeof ORDERS)[number]
  query: string
}

interface Row {
  item: Item
  name: string
  /** with everything it is found by */
  words: string
  changedAt: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The person's own foods and recipes in one list.
export function ownItems({ foods, recipes }: Own, { show, order, query }: Wanted): Item[] {
  const rows: Row[] = [
    ...(show === 'recipes' ? [] : foods.map(rowOfFood)),
    ...(show === 'foods' ? [] : recipes.map(rowOfRecipe)),
  ]
  return rows
    .filter(({ words }) => matches(words, query))
    .sort((a, b) => (order === 'name' ? a.name.localeCompare(b.name) : b.changedAt.localeCompare(a.changedAt)))
    .map(({ item }) => item)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rowOfFood(food: ListedFood): Row {
  const { name, brand, updatedAt: changedAt } = food
  return { item: { kind: 'food', food }, name, words: `${name} ${brand ?? ''}`, changedAt }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rowOfRecipe(recipe: ListedRecipe): Row {
  const { name, updatedAt: changedAt } = recipe
  return { item: { kind: 'recipe', recipe }, name, words: name, changedAt }
}
