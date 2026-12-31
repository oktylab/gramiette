import { YOU_MEAL_REMINDERS } from '@/frontend/features/you/config/youMeals'
import type { UserSettings } from '@/shared/config/settings/app'
import type { AtTime } from '@/shared/config/settings/reminders'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { mealStarts, usualStarts } from '@/frontend/utils/foods/foodMealTimes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type DraftSettings = Pick<UserSettings, 'mealSlots' | 'mealReminders' | 'dayStartHour'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouMealDraft {
  id: string
  name: string
  icon?: FoodIcon | undefined
  from: string
  reminder: AtTime
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf(settings: DraftSettings, id: string): YouMealDraft {
  const slot = settings.mealSlots.find((one) => one.id === id)
  return {
    id,
    name: slot?.name ?? '',
    icon: slot?.icon,
    from: mealStarts(settings)[id] ?? '',
    reminder: settings.mealReminders[id] ?? { enabled: false, time: YOU_MEAL_REMINDERS[id] ?? '12:30' },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function withDraft(
  settings: DraftSettings,
  { id, name, icon, from, reminder }: YouMealDraft,
): Pick<UserSettings, 'mealSlots' | 'mealReminders'> {
  const { mealSlots, mealReminders } = settings
  const old = mealSlots.find((slot) => slot.id === id)
  const own = from && from !== usualStarts(settings)[id] ? { from } : {}
  const meal = { id, name: name.trim() || (old?.name ?? ''), ...(icon && { icon }), ...own }
  return {
    mealSlots: old ? mealSlots.map((slot) => (slot.id === id ? meal : slot)) : [...mealSlots, meal],
    mealReminders: reminder.enabled || mealReminders[id] ? { ...mealReminders, [id]: reminder } : mealReminders,
  }
}
