'use client'
import type { ReactElement } from 'react'
import { ErrorBox, Skeleton } from '@/components/ui'
import { readings } from '@/contracts/readings'
import { goals } from '@/contracts/goals'
import { addDays } from '@/domain/days'
import { useReadyEnergy } from '@/features/progress/useReadyEnergy'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import { FirstWeightCard } from './FirstWeightCard'
import { WeightHistoryCard } from './WeightHistoryCard'

// As far back as one question to the engine may go.
const DAYS_BACK = 730

export function WeightCard(): ReactElement {
  const { t } = useApp()
  const today = localISO()
  const { data, error, reload } = useAnswer(readings.list, {
    query: { from: addDays(today, -DAYS_BACK), to: today, kind: 'weight' },
  })
  const energy = useReadyEnergy()
  const goal = useAnswer(goals.list, {}).data?.current ?? null
  if (!data) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={380} />
  const [first, ...rest] = data.items
  if (!first) return <FirstWeightCard today={today} goalKg={goal?.targetKg ?? null} />
  return <WeightHistoryCard items={[first, ...rest]} energy={energy} goal={goal} today={today} />
}
