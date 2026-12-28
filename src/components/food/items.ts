import type { Food, LoggedFood } from '@/contracts/foods'
import type { ListedRecipe } from '@/contracts/recipes'
import type { ListedMeal } from '@/contracts/savedMeals'

// With the amount it was logged with last, where the list tells it.
export type ListedFood = Food & Partial<Pick<LoggedFood, 'last'>>
export type RecipeDto = Pick<ListedRecipe, 'id' | 'name' | 'servings' | 'ingredients' | 'nutrition'>
export type SavedMeal = Pick<ListedMeal, 'id' | 'name' | 'items' | 'totals'>

// What a list of foods holds.
export type Item =
  { kind: 'food'; food: ListedFood } | { kind: 'recipe'; recipe: RecipeDto } | { kind: 'meal'; meal: SavedMeal }

export const foodItem = (food: ListedFood): Item => ({ kind: 'food', food })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function contentOf(item: Item): { id: string; name: string } {
  if (item.kind === 'food') return item.food
  return item.kind === 'recipe' ? item.recipe : item.meal
}

export const itemId = (item: Item): string => contentOf(item).id
export const itemName = (item: Item): string => contentOf(item).name

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Those on the phone in their order, each with what was just told of it, then the ones that are new.
export function withNews(here: Item[], told: Food[]): Item[] {
  const news = new Map(told.map((food) => [food.id, food]))
  // the last amount is known only on the phone, so it stays
  const updated = here.map((item) =>
    item.kind === 'food' ? foodItem({ ...item.food, ...news.get(item.food.id) }) : item,
  )
  return withoutTwins([...updated, ...told.map(foodItem)])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Of two that are the same the first one stays.
export function withoutTwins(items: Item[]): Item[] {
  const ids = items.map(itemId)
  return items.filter((item, at) => ids.indexOf(itemId(item)) === at)
}
