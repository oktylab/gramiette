import type { UserSettings } from '@/config/settings/app'
import { MEAL_NAMES } from '@/config/settings/meals'
import type { FoodIcon } from '@/domain/foodIcons'
import { foodIcon } from '@/rules/foods/foodIcon'

const USUAL: Record<string, FoodIcon> = {
  breakfast: 'croissant',
  lunch: 'salad',
  dinner: 'noodles',
  snacks: 'cookie',
}

const NAMES = new Map<string, Partial<Record<string, string>>>(Object.entries(MEAL_NAMES))

type MealList = UserSettings['mealSlots']

const byName = new Map(Object.entries(MEAL_NAMES).flatMap(([id, names]) => Object.values(names).map((n) => [n, id])))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mealIcon({ name, icon }: { name: string; icon?: FoodIcon | undefined }): FoodIcon {
  return icon ?? USUAL[byName.get(name.trim()) ?? ''] ?? foodIcon(name)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function translateMeals(meals: MealList, from: string, to: string): MealList {
  return meals.map((meal) => {
    const names = NAMES.get(meal.id)
    return meal.name === names?.[from] ? { ...meal, name: names[to] ?? meal.name } : meal
  })
}
