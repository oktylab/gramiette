import type { Intake } from '@/contracts/intakes'

// By day, then by the clock: a dose noted later still stands at its own day.
export function newestFirst<Taken extends Pick<Intake, 'date' | 'takenAt'>>(items: Taken[]): Taken[] {
  return [...items].sort((a, b) => b.date.localeCompare(a.date) || b.takenAt.localeCompare(a.takenAt))
}
