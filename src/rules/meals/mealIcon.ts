import { MEAL_NAMES } from '@/config/mealNames'
import type { FoodIcon } from '@/domain/foodIcons'
import { foodIcon } from '@/rules/foods/foodIcon'

const USUAL: Record<string, FoodIcon> = { breakfast: 'croissant', lunch: 'salad', dinner: 'noodles', snacks: 'cookie' }

const byName = new Map(Object.entries(MEAL_NAMES).flatMap(([id, names]) => Object.values(names).map((n) => [n, id])))

// The drawing of a meal: the one that was chosen, else the one its name asks for.
export function mealIcon({ name, icon }: { name: string; icon?: FoodIcon | undefined }): FoodIcon {
  return icon ?? USUAL[byName.get(name.trim()) ?? ''] ?? foodIcon(name)
}
