'use client'
import type { ReactElement } from 'react'
import type { History } from '@/contracts/history'
import { useReadyEnergy } from '@/features/progress/energy/useReadyEnergy'
import { useApp } from '@/page/app/useApp'
import { proteinMeals } from './proteinMeals'
import { ProteinMealsFact } from './ProteinMealsFact'
import { WeekFact } from './WeekFact'

interface FoodFactsProps {
  history: History
}

export function FoodFacts({ history: { days, bodyWeights } }: FoodFactsProps): ReactElement {
  const { user } = useApp()
  const energy = useReadyEnergy()
  const weightKg = energy?.body.trendKg ?? bodyWeights.at(-1)?.weightKg ?? null
  const meals = proteinMeals(days, weightKg, user.settings.mealSlots.length)
  return (
    <dl className="facts">
      {meals && <ProteinMealsFact meals={meals} isByWeight={!!weightKg} />}
      <WeekFact />
    </dl>
  )
}
