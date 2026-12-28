import type { SupplementSchedule } from '@/domain/supplements'

const DAYS_A_WEEK = 7

// What is stored: every day is written as no day, and null when nothing was chosen.
export function scheduleOf({ times, days, servings }: SupplementSchedule): SupplementSchedule | null {
  const isDaily = days.length === DAYS_A_WEEK
  if (!times.length && isDaily && servings === 1) return null
  return { times, days: isDaily ? [] : days, servings }
}
