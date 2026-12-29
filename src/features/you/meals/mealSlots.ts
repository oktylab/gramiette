import type { UserSettings } from '@/config/settings/app'

type MealSlots = UserSettings['mealSlots']

export function movedMeal(slots: MealSlots, id: string, by: -1 | 1): MealSlots {
  const at = slots.findIndex((slot) => slot.id === id)
  const others = slots.filter((slot) => slot.id !== id)
  return [...others.slice(0, at + by), ...slots.slice(at, at + 1), ...others.slice(at + by)]
}
