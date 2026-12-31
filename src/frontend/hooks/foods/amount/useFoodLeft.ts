import { useSuspenseQueries } from '@tanstack/react-query'
import type { MacroCode } from '@/shared/enums/nutrients'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodLeft(date: string): (code: MacroCode | 'energy') => number | null {
  const [{ data: day }, { data: plan }] = useSuspenseQueries({
    queries: [diaryQueries.day(date), energyQueries.targets(date)],
  })
  return (code) => {
    const goal = plan.current?.[code]
    return goal ? goal - (day.totals.totals[code] ?? 0) : null
  }
}
