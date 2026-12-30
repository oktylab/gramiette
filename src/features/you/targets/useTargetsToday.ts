import { useState } from 'react'
import { type DayTargets, targets } from '@/contracts/targets'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'

export function useTargetsToday(): DayTargets {
  const [date] = useState(() => localISO())
  return useData(targets.get, { query: { date } })
}
