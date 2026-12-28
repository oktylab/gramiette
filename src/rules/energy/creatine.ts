import { addDays, daysBetween } from '@/domain/days'

// Days in which the water comes after the first dose, and leaves after the last.
export const CREATINE_DAYS = 28

// After a pause this long the muscles are empty, and the water comes anew; our judgement.
const EMPTY_AFTER = 42

// This many days without a dose are a stop, not a forgotten scoop.
const STOPPED_AFTER = 7

// Creatine holds about a kilo of water in the muscles, which must not be read as tissue. The days on which it may be
// moving, from the days it was taken.
export function creatineMoves(taken: string[], today: string): Set<string> {
  const begins = taken.flatMap((date, i) => {
    const before = taken[i - 1]
    const starts = before === undefined || daysBetween(before, date) > EMPTY_AFTER
    const stops = daysBetween(date, taken[i + 1] ?? today) > STOPPED_AFTER
    return [...(starts ? [date] : []), ...(stops ? [addDays(date, 1)] : [])]
  })
  return new Set(begins.flatMap((from) => Array.from({ length: CREATINE_DAYS }, (_, day) => addDays(from, day))))
}
