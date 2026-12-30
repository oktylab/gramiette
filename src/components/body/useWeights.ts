import { WEIGHTS_DAYS_BACK } from '@/config/body'
import { type Reading, readings } from '@/contracts/readings'
import { addDays } from '@/domain/days'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'

// Every weight there is, the oldest first.
export function useWeights(): { items: Reading[] } {
  const today = localISO()
  return useData(readings.list, { query: { from: addDays(today, -WEIGHTS_DAYS_BACK), to: today, kind: 'weight' } })
}
