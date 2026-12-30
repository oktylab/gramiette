import { DRINKS_SLOT } from '@/domain/entries'
import type { User } from '@/contracts/profile'
import type { T } from '@/i18n'

export function mealName({ settings }: User, id: string, t: T): string {
  if (id === DRINKS_SLOT) return t('food.drinks')
  return settings.mealSlots.find((meal) => meal.id === id)?.name ?? id
}
