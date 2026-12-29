import { diary } from '@/contracts/diary'
import { targets } from '@/contracts/targets'
import type { MacroCode } from '@/domain/macros'
import { useAnswer } from '@/page/api/useAnswer'

// What the day still has room for: its targets minus everything in it, supplements too. null without a target.
export function useLeft(date: string): (code: MacroCode | 'energy') => number | null {
  const day = useAnswer(diary.day, { params: { date } }).data
  const target = useAnswer(targets.get, { query: { date } }).data?.current
  return (code) => {
    const goal = target?.[code]
    return goal && day ? goal - (day.totals.combined.totals[code] ?? 0) : null
  }
}
