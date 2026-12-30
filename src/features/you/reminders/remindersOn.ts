import type { UserSettings } from '@/config/settings/app'

export function remindersOn({
  waterReminders,
  weighInReminder,
}: Pick<UserSettings, 'waterReminders' | 'weighInReminder'>): number {
  return [waterReminders, weighInReminder].filter(({ enabled }) => enabled).length
}
