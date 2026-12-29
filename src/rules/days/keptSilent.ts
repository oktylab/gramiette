import { z } from 'zod'
import type { UserSettings } from '@/config/settings/app'
import { clock } from '@/config/settings/checks'
import type { AtTime } from '@/config/settings/reminders'
import { minutesOf } from './clock'

const Older = z.object({ quietHours: z.object({ enabled: z.literal(true), from: clock, to: clock }) })
type Hours = z.infer<typeof Older>['quietHours']

type Reminders = Pick<UserSettings, 'waterReminders' | 'weighInReminder' | 'mealReminders'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// An older version had hours in which nothing could remind. What they kept silent stays silent without them; null where
// there were none.
export function keptSilent(stored: unknown, now: Reminders): Reminders | null {
  const older = Older.safeParse(stored)
  if (!older.success) return null
  const { quietHours: quiet } = older.data
  const heard = (one: AtTime): AtTime => ({ ...one, enabled: one.enabled && !isQuiet(quiet, one.time) })
  return {
    waterReminders: { ...now.waterReminders, ...outside(quiet, now.waterReminders) },
    weighInReminder: heard(now.weighInReminder),
    mealReminders: Object.fromEntries(Object.entries(now.mealReminders).map(([id, one]) => [id, heard(one)])),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The part of a day's window before and after the quiet hours, and none where they cover it.
function outside(
  quiet: Hours,
  { enabled, ...hours }: UserSettings['waterReminders'],
): Pick<UserSettings['waterReminders'], 'enabled' | 'from' | 'to'> {
  const from = isQuiet(quiet, hours.from) ? quiet.to : hours.from
  const to = isQuiet(quiet, hours.to) ? quiet.from : hours.to
  if (minutesOf(from) >= minutesOf(to)) return { enabled: false, from: hours.from, to: hours.to }
  return { enabled, from, to }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `from` counts, `to` does not. Hours that end before they start run over midnight; that end where they start are none.
function isQuiet({ from, to }: Hours, time: string): boolean {
  const [start, end, at] = [minutesOf(from), minutesOf(to), minutesOf(time)]
  return start <= end ? at >= start && at < end : at >= start || at < end
}
