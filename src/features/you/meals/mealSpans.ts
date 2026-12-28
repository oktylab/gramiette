import type { UserSettings } from '@/config/settings/app'
import { mealStarts } from '@/rules/meals/mealTimes'

interface MealSpan {
  /** HH:MM */
  from: string
  to: string
}

// The hours in which food goes to a meal by itself: up to the start of the next one, and round to the first.
export function mealSpans(
  settings: Pick<UserSettings, 'mealSlots' | 'dayStartHour'>,
): Partial<Record<string, MealSpan>> {
  const starts = Object.entries(mealStarts(settings)).sort(([, a], [, b]) => a.localeCompare(b))
  return Object.fromEntries(
    starts.map(([id, from], index) => {
      const [, to] = starts[(index + 1) % starts.length] ?? [id, from]
      return [id, { from, to }]
    }),
  )
}
