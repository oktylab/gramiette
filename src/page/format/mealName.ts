import type { User } from '@/contracts/profile'
import type { T } from '@/i18n'

// Drinks have a place in the diary, but are none of the meals a person names.
export function mealName({ settings }: User, id: string, t: T): string {
  if (id === 'drinks') return t('food.drinks')
  return settings.mealSlots.find((meal) => meal.id === id)?.name ?? id
}
