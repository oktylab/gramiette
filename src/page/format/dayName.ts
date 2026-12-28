import type { Fmt } from './format'

// 18 October 2026 is a Sunday, the day with the number 0.
const FIRST_SUNDAY = 18

export function dayName(fmt: Pick<Fmt, 'date'>, day: number, weekday: 'narrow' | 'short' | 'long' = 'short'): string {
  return fmt.date(`2026-10-${FIRST_SUNDAY + day}`, { weekday })
}
