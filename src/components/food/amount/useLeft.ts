import { diary } from '@/contracts/diary'
import { targets } from '@/contracts/targets'
import type { MacroCode } from '@/domain/nutrients'
import { useData } from '@/page/api/useData'

export function useLeft(date: string): (code: MacroCode | 'energy') => number | null {
  const day = useData(diary.day, { params: { date } })
  const target = useData(targets.get, { query: { date } }).current
  return (code) => {
    const goal = target?.[code]
    return goal ? goal - (day.totals.totals[code] ?? 0) : null
  }
}
