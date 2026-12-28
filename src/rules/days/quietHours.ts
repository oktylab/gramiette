import type { UserSettings } from '@/config/settings/app'
import { minutesOf } from './clock'

// `from` counts, `to` does not. A window that ends before it starts runs over midnight; one that ends where it starts
// is none.
export function inQuietHours({ enabled, from, to }: UserSettings['quietHours'], minutes: number): boolean {
  if (!enabled) return false
  const start = minutesOf(from)
  const end = minutesOf(to)
  if (start <= end) return minutes >= start && minutes < end
  return minutes >= start || minutes < end
}
