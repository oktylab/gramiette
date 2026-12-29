import type { UserSettings } from '@/config/settings/app'

export function remindersOn(settings: UserSettings): number {
  const { waterReminders, logReminder, weighInReminder, proteinNudge, weeklySummary } = settings
  return [
    waterReminders.enabled,
    logReminder.enabled,
    weighInReminder.enabled,
    proteinNudge.enabled,
    weeklySummary,
    ...settings.mealSlots.map(({ id }) => settings.mealReminders[id]?.enabled),
  ].filter(Boolean).length
}
