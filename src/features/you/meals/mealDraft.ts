import type { UserSettings } from '@/config/settings/app'
import type { AtTime } from '@/config/settings/reminders'
import type { FoodIcon } from '@/domain/foodIcons'
import { mealStarts, usualStarts } from '@/rules/meals/mealTimes'
import { MIDDLE_OF_THE_DAY, USUAL } from './mealDraft.const'

type MealSettings = Pick<UserSettings, 'mealSlots' | 'mealReminders' | 'dayStartHour'>

// All there is to say of one meal.
export interface MealDraft {
  id: string
  name: string
  /** left out as long as the drawing follows the name */
  icon?: FoodIcon | undefined
  /** empty as long as it has no hours of its own */
  from: string
  reminder: AtTime
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf(settings: MealSettings, id: string): MealDraft {
  const slot = settings.mealSlots.find((one) => one.id === id)
  return {
    id,
    name: slot?.name ?? '',
    icon: slot?.icon,
    from: mealStarts(settings)[id] ?? '',
    reminder: settings.mealReminders[id] ?? { enabled: false, time: USUAL[id] ?? MIDDLE_OF_THE_DAY },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// With the meal as it is in the draft, at the end when it is new. Its usual hour is not kept, so that it can move with the
// start of the day, and neither is an empty name.
export function withDraft(
  settings: MealSettings,
  { id, name, icon, from, reminder }: MealDraft,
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
