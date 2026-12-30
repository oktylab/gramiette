import { useMemo } from 'react'
import { habits } from '@/contracts/habits'
import type { Portion } from '@/domain/food'
import { useLater } from '@/page/api/useLater'
import { localISO } from '@/page/format/days'

export function useLastAmounts(): Map<string, Portion> {
  const recent = useLater(habits.recent, {})?.items
  const frequent = useLater(habits.frequent, { query: { today: localISO() } })?.items
  return useMemo(() => {
    const amounts = new Map<string, Portion>()
    for (const { id, last } of [...(frequent ?? []), ...(recent ?? [])]) {
      if (last) amounts.set(id, { amount: last.amount, unit: last.unit })
    }
    return amounts
  }, [recent, frequent])
}
