import { foodItem, type Item, type ListedFood } from '@/components/food'
import type { Order } from '@/config/settings/food'
import type { ListedRecipe } from '@/contracts/recipes'

const LENGTH = 30
// The person's own recipes start here when nothing says how often they are used.
const OWN_AT = 3

interface Used {
  recent: ListedFood[]
  /** the ones logged most, first; left empty for the latest first */
  often: ListedFood[]
  recipes: ListedRecipe[]
}

// Recent foods and recipes mixed. Ordered for a meal, what was used at that meal stands on top.
export function quickItems({ recent, often, recipes }: Used, order: Order, mealSlot: string): Item[] {
  // A food in both lists is kept where it stands first.
  const listed = [...often, ...recent]
  const foods = listed.filter(({ id }, index) => listed.findIndex((food) => food.id === id) === index).map(foodItem)
  const isForMeal = ({ last }: ListedRecipe): boolean => order === 'meal' && last?.mealSlot === mealSlot
  const itemOf = (recipe: ListedRecipe): Item => ({ kind: 'recipe', recipe })
  const top = recipes.filter(isForMeal).map(itemOf)
  const rest = recipes.filter((recipe) => !isForMeal(recipe)).map(itemOf)
  return [...top, ...foods.slice(0, OWN_AT), ...rest, ...foods.slice(OWN_AT)].slice(0, LENGTH)
}
