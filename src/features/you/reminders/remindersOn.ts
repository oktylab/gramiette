import type { UserSettings } from '@/config/settings/app'

export function remindersOn({
  waterReminders,
  weighInReminder,
  mealReminders,
  mealSlots,
}: Pick<UserSettings, 'waterReminders' | 'weighInReminder' | 'mealReminders' | 'mealSlots'>): number {
  const ofMeals = mealSlots.map(({ id }) => mealReminders[id]?.enabled)
  return [waterReminders.enabled, weighInReminder.enabled, ...ofMeals].filter(Boolean).length
}
