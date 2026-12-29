'use client'
import type { ReactElement } from 'react'
import { ErrorBox, Skeleton } from '@/components/ui'
import { readings } from '@/contracts/readings'
import { goals } from '@/contracts/goals'
import { addDays } from '@/domain/days'
import { useReadyEnergy } from '@/features/progress/data/useReadyEnergy'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { localISO } from '@/page/format/days'
import type { Span } from '@/features/progress/range/range'
import { FirstWeightCard } from './FirstWeightCard'
import type { WeightFacts } from './weightChart'
import { WeightHistoryCard } from './WeightHistoryCard'
import { WEIGHTS_DAYS_BACK } from '@/config/body'

interface WeightCardProps {
  days: Span
  /** up to the day the goal is reached */
  showsGoal: boolean
}

export function WeightCard({ days, showsGoal }: WeightCardProps): ReactElement {
  const { t } = useApp()
  const today = localISO()
  const { data, error, reload } = useAnswer(readings.list, {
    query: { from: addDays(today, -WEIGHTS_DAYS_BACK), to: today, kind: 'weight' },
  })
  const energy = useReadyEnergy()
  const goal = useAnswer(goals.list, {}).data?.current ?? null
  if (!data) return error ? <ErrorBox error={error} onRetry={() => void reload()} t={t} /> : <Skeleton height={380} />
  const [first, ...rest] = data.items
  if (!first) return <FirstWeightCard />
  const facts: WeightFacts = { items: [first, ...rest], energy, goal, today }
  return <WeightHistoryCard facts={facts} days={days} showsGoal={showsGoal} />
}
