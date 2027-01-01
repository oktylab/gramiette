import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import type { User } from '@/shared/schemas/profile/profile'
import type { T } from '@/shared/i18n/language/translator'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function formatMealName({ settings }: User, id: string, t: T): string {
  if (id === DRINKS_SLOT) return t('food.drinks')
  return settings.mealSlots.find((meal) => meal.id === id)?.name ?? id
}
