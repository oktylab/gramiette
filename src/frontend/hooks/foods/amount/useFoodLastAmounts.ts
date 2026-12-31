import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import type { Portion } from '@/shared/schemas/foods/food'
import { clockCalendar } from '@/frontend/services/clock/ClockCalendar'
import { diaryQueries } from '@/frontend/queries/diaryQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodLastAmounts(): Map<string, Portion> {
  const recent = useQuery(diaryQueries.recentFoods()).data?.items
  const frequent = useQuery(diaryQueries.frequentFoods({ today: clockCalendar.localISO() })).data?.items
  return useMemo(() => {
    const amounts = new Map<string, Portion>()
    for (const { id, last } of [...(frequent ?? []), ...(recent ?? [])]) {
      if (last) amounts.set(id, { amount: last.amount, unit: last.unit })
    }
    return amounts
  }, [recent, frequent])
}
