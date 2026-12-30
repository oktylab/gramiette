import type { Eaten } from '@/components/food/plate/eaten'
import type { RingDay } from '@/contracts/rings'
import { MACRO_CODES } from '@/domain/macros'

const CODES = ['energy', ...MACRO_CODES] as const

// What the calendar knows of the food of a day. Nothing when no food was written down.
export function eatenOn({ logged, values, partial }: Pick<RingDay, 'logged' | 'values' | 'partial'>): Eaten | null {
  if (!logged) return null
  const eaten: Eaten = { totals: {}, flags: {}, count: 1 }
  for (const code of CODES) {
    const value = values[code]
    if (value !== undefined) eaten.totals[code] = value
    if (partial.includes(code)) eaten.flags[code] = 'partial'
  }
  return eaten
}
