import { foodItem, type Item, type ListedFood } from '@/components/food'
import type { ListedRecipe } from '@/contracts/recipes'
import type { ListedMeal } from '@/contracts/savedMeals'

export const ORDERS = ['meal', 'latest', 'often'] as const
export type Order = (typeof ORDERS)[number]

const LENGTH = 30
// The person's own recipes and meals start here when nothing says how often they are used.
const OWN_AT = 3

interface Used {
  recent: ListedFood[]
  /** the ones logged most, first; left empty for the latest first */
  often: ListedFood[]
  meals: ListedMeal[]
  recipes: ListedRecipe[]
}

// Recent foods, recipes and saved meals mixed. Ordered for a meal, what was used at that meal stands on top.
export function quickItems({ recent, often, meals, recipes }: Used, order: Order, mealSlot: string): Item[] {
  // A food in both lists is kept where it stands first.
  const listed = [...often, ...recent]
  const foods = listed.filter(({ id }, index) => listed.findIndex((food) => food.id === id) === index).map(foodItem)
  const own: { item: Item; slot?: string }[] = [
    ...meals.map((meal) => ({ item: { kind: 'meal' as const, meal }, slot: meal.last?.mealSlot })),
    ...recipes.map((recipe) => ({ item: { kind: 'recipe' as const, recipe }, slot: recipe.last?.mealSlot })),
  ]
  const isForMeal = ({ slot }: { slot?: string }): boolean => order === 'meal' && slot === mealSlot
  const top = own.filter(isForMeal).map(({ item }) => item)
  const rest = own.filter((used) => !isForMeal(used)).map(({ item }) => item)
  return [...top, ...foods.slice(0, OWN_AT), ...rest, ...foods.slice(OWN_AT)].slice(0, LENGTH)
}
