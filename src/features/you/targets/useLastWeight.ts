import { useState } from 'react'
import { readings } from '@/contracts/readings'
import { addDays } from '@/domain/days'
import { useAnswer } from '@/page/api/useAnswer'
import { localISO } from '@/page/format/days'

// An older weight says little about the body of today.
const LOOKS_BACK_DAYS = 90

export function useLastWeight(): number | undefined {
  const [today] = useState(() => localISO())
  const { data } = useAnswer(readings.list, {
    query: { from: addDays(today, -LOOKS_BACK_DAYS), to: today, kind: 'weight' },
  })
  return data?.items.at(-1)?.value
}
