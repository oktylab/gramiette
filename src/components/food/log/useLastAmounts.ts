import { useMemo } from 'react'
import { habits } from '@/contracts/habits'
import type { Portion } from '@/domain/food'
import { useAnswer } from '@/page/api/useAnswer'
import { localISO } from '@/page/format/days'

// The amounts the foods logged lately or often were logged with, by the id of the food.
export function useLastAmounts(): Map<string, Portion> {
  const recent = useAnswer(habits.recent, {}).data?.items
  const frequent = useAnswer(habits.frequent, { query: { today: localISO() } }).data?.items
  return useMemo(() => {
    const amounts = new Map<string, Portion>()
    // Recent ones after the frequent ones, because the later of two stays.
    for (const { id, last } of [...(frequent ?? []), ...(recent ?? [])]) {
      if (last) amounts.set(id, { amount: last.amount, unit: last.unit })
    }
    return amounts
  }, [recent, frequent])
}
