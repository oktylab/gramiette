import { MEAL_NAMES } from '@/shared/config/settings/meals'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { foodIcons } from '@/shared/calculations/foods/FoodIcons'
import { YOU_MEAL_ICONS } from '@/frontend/features/you/config/youMeals'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youMealIcon({ name, icon }: { name: string; icon?: FoodIcon | undefined }): FoodIcon {
  const said = name.trim()
  const [usual = ''] = Object.entries(MEAL_NAMES).find(([, { en, fr }]) => en === said || fr === said) ?? []
  return icon ?? YOU_MEAL_ICONS[usual] ?? foodIcons.of(name)
}
