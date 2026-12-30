import { diary } from '@/contracts/diary'
import { targets } from '@/contracts/targets'
import type { MacroCode } from '@/domain/macros'
import { useData } from '@/page/api/useData'

// What the day still has room for: its targets minus everything in it. null without a target.
export function useLeft(date: string): (code: MacroCode | 'energy') => number | null {
  const day = useData(diary.day, { params: { date } })
  const target = useData(targets.get, { query: { date } }).current
  return (code) => {
    const goal = target?.[code]
    return goal ? goal - (day.totals.totals[code] ?? 0) : null
  }
}
