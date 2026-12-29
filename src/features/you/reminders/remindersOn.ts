import type { UserSettings } from '@/config/settings/app'

// Those of the page of reminders; a meal has its own with it.
export function remindersOn({
  waterReminders,
  weighInReminder,
}: Pick<UserSettings, 'waterReminders' | 'weighInReminder'>): number {
  return [waterReminders, weighInReminder].filter(({ enabled }) => enabled).length
}
