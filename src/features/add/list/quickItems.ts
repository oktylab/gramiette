import { foodItem, type Item, type ListedFood } from '@/components/food/item/item'
import type { ListedRecipe } from '@/contracts/recipes'

const LENGTH = 30

const OWN_AT = 3

interface Used {
  recent: ListedFood[]
  often: ListedFood[]
  recipes: ListedRecipe[]
}

export function quickItems({ recent, often, recipes }: Used, mealSlot: string): Item[] {
  const listed = [...often, ...recent]
  const foods = listed.filter(({ id }, index) => listed.findIndex((food) => food.id === id) === index).map(foodItem)
  const isForMeal = ({ last }: ListedRecipe): boolean => last?.mealSlot === mealSlot
  const itemOf = (recipe: ListedRecipe): Item => ({ kind: 'recipe', recipe })
  const top = recipes.filter(isForMeal).map(itemOf)
  const rest = recipes.filter((recipe) => !isForMeal(recipe)).map(itemOf)
  return [...top, ...foods.slice(0, OWN_AT), ...rest, ...foods.slice(OWN_AT)].slice(0, LENGTH)
}
