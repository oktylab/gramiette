import { addDays } from '@/domain/days'
import { median } from '@/domain/numbers'

export interface LowDay {
  date: string
  kcal: number
  /** the median of the two weeks before */
  usual: number
}

const DAYS_BACK = 14

// Fewer days than this make no "usual"; the target of the day stands in.
const NEEDS_DAYS = 5

// Days with much less food than usual, about which nobody said anything. Half logged or a true small day? No rule can
// tell, so the app asks, and until the answer comes the day counts with doubt.
export function lowDays(
  eaten: Map<string, number>,
  unsaid: Set<string>,
  share: number,
  targetOn: (date: string) => number | undefined,
): LowDay[] {
  return [...unsaid].sort().flatMap((date) => {
    const kcal = eaten.get(date)
    if (kcal === undefined) return []
    const before = Array.from({ length: DAYS_BACK }, (_, i) => eaten.get(addDays(date, -1 - i)))
    const known = before.filter((value) => value !== undefined)
    const usual = known.length >= NEEDS_DAYS ? median(known) : (targetOn(date) ?? 0)
    return kcal < share * usual ? [{ date, kcal: Math.round(kcal), usual: Math.round(usual) }] : []
  })
}
