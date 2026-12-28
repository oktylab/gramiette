import { MEAL_NAMES } from '@/config/mealNames'
import type { UserSettings } from '@/config/settings/app'

type Meals = UserSettings['mealSlots']

const NAMES = new Map<string, Partial<Record<string, string>>>(Object.entries(MEAL_NAMES))

// The names the app gave follow the language; a name the person gave stays.
export function translateMeals(meals: Meals, from: string, to: string): Meals {
  return meals.map((meal) => {
    const names = NAMES.get(meal.id)
    return meal.name === names?.[from] ? { ...meal, name: names[to] ?? meal.name } : meal
  })
}
