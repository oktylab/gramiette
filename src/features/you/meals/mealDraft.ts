import type { UserSettings } from '@/config/settings/app'
import type { AtTime } from '@/config/settings/reminders'
import type { FoodIcon } from '@/domain/foodIcons'
import { mealStarts, usualStarts } from '@/rules/meals/mealTimes'

const USUAL: Partial<Record<string, string>> = { breakfast: '08:00', dinner: '19:30', snacks: '16:00' }

const MIDDLE_OF_THE_DAY = '12:30'

type DraftSettings = Pick<UserSettings, 'mealSlots' | 'mealReminders' | 'dayStartHour'>

export interface MealDraft {
  id: string
  name: string
  icon?: FoodIcon | undefined
  from: string
  reminder: AtTime
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function draftOf(settings: DraftSettings, id: string): MealDraft {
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
export function withDraft(
  settings: DraftSettings,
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
