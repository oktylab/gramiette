import { useSuspenseQueries } from '@tanstack/react-query'
import { useDeferredValue } from 'react'
import type { MacroCode } from '@/shared/enums/nutrients'
import { diaryQueries } from '@/frontend/queries/diaryQueries'
import { energyQueries } from '@/frontend/queries/energyQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodLeft(date: string): (code: MacroCode | 'energy') => number | null {
  const asked = useDeferredValue(date)
  const [{ data: day }, { data: plan }] = useSuspenseQueries({
    queries: [diaryQueries.day(asked), energyQueries.targets(asked)],
  })
  return (code) => {
    const goal = plan.current?.[code]
    return goal ? goal - (day.totals.totals[code] ?? 0) : null
  }
}
