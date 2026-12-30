'use client'
import type { ReactElement } from 'react'
import { useWeights } from '@/components/body/useWeights'
import { goals } from '@/contracts/goals'
import { useReadyEnergy } from '@/features/progress/energy/useReadyEnergy'
import { useRange } from '@/features/progress/range/useRange'
import { useData } from '@/page/api/useData'
import { localISO } from '@/page/format/days'
import type { WeightFacts } from './changeFact'
import { FirstWeightCard } from './FirstWeightCard'
import { WeightHistoryCard } from './WeightHistoryCard'

export function WeightCard(): ReactElement {
  const { days, range } = useRange()
  const today = localISO()
  const { items } = useWeights()
  const energy = useReadyEnergy()
  const goal = useData(goals.list, {}).current
  const [first, ...rest] = items
  if (!first) return <FirstWeightCard />
  const facts: WeightFacts = { items: [first, ...rest], energy, goal, today }
  return <WeightHistoryCard facts={facts} days={days} showsGoal={range === 'goal'} />
}
