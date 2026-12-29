import type { ListedRecipe } from '@/contracts/recipes'
import { matches } from '@/domain/matches'
import { foodItem, type Item, itemId, itemName, type ListedFood, withoutTwins } from './items'

export interface Own {
  foods: ListedFood[]
  recipes: ListedRecipe[]
  /** foods with a star, also those the person did not make */
  starred: ListedFood[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Everything the person made or kept that the typed words find: those with a star first, then by name.
export function ownItems({ foods, recipes, starred }: Own, query = ''): Item[] {
  const stars = new Set(starred.map(({ id }) => id))
  const kept = [...foods, ...starred].map(foodItem)
  const made = recipes.map((recipe): Item => ({ kind: 'recipe', recipe }))
  const rank = (item: Item): number => (stars.has(itemId(item)) ? 0 : 1)
  return withoutTwins([...kept, ...made])
    .filter((item) => matches(wordsOf(item), query))
    .sort((a, b) => rank(a) - rank(b) || itemName(a).localeCompare(itemName(b)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A food is found by its brand too.
function wordsOf(item: Item): string {
  return item.kind === 'food' ? `${item.food.name} ${item.food.brand ?? ''}` : item.recipe.name
}
