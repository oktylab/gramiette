import type { UserSettings } from '@/config/settings/app'

export function remindersOn(settings: UserSettings): number {
  const { waterReminders, supplementReminders, logReminder, weighInReminder, proteinNudge, weeklySummary } = settings
  return [
    waterReminders.enabled,
    supplementReminders,
    logReminder.enabled,
    weighInReminder.enabled,
    proteinNudge.enabled,
    weeklySummary,
    ...settings.mealSlots.map(({ id }) => settings.mealReminders[id]?.enabled),
  ].filter(Boolean).length
}
