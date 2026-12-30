import type { Food, LoggedFood } from '@/contracts/foods'
import type { ListedRecipe } from '@/contracts/recipes'
import type { T } from '@/i18n'

export type ListedFood = Food & Partial<Pick<LoggedFood, 'last'>>

export type RecipeDto = Pick<ListedRecipe, 'id' | 'name' | 'icon' | 'servings' | 'split' | 'ingredients' | 'nutrition'>

export type Item = { kind: 'food'; food: ListedFood } | { kind: 'recipe'; recipe: RecipeDto }

export const foodCount = (n: number, t: T): string => t(n === 1 ? 'food.oneFood' : 'food.nFoods', { n })

export const foodItem = (food: ListedFood): Item => ({ kind: 'food', food })

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function contentOf(item: Item): { id: string; name: string } {
  return item.kind === 'food' ? item.food : item.recipe
}

export const itemId = (item: Item): string => contentOf(item).id

export const itemName = (item: Item): string => contentOf(item).name

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withNews(here: Item[], told: Food[]): Item[] {
  const news = new Map(told.map((food) => [food.id, food]))
  const updated = here.map((item) =>
    item.kind === 'food' ? foodItem({ ...item.food, ...news.get(item.food.id) }) : item,
  )
  return withoutTwins([...updated, ...told.map(foodItem)])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withoutTwins(items: Item[]): Item[] {
  const ids = items.map(itemId)
  return items.filter((item, at) => ids.indexOf(itemId(item)) === at)
}
