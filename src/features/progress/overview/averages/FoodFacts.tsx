'use client'
import type { ReactElement } from 'react'
import type { History } from '@/contracts/history'
import { useReadyEnergy } from '@/features/progress/useReadyEnergy'
import { useApp } from '@/page/app/useApp'
import { ProteinMealsFact } from './ProteinMealsFact'
import { proteinMeals } from './proteinMeals'
import { WeekFact } from './WeekFact'

interface FoodFactsProps {
  history: History
}

export function FoodFacts({ history: { days, bodyWeights } }: FoodFactsProps): ReactElement {
  const { t, user } = useApp()
  const energy = useReadyEnergy()
  const weightKg = energy?.body.trendKg ?? bodyWeights.at(-1)?.weightKg ?? null
  const meals = proteinMeals(days, weightKg, user.settings.mealSlots.length)
  return (
    <dl className="facts">
      {meals && <ProteinMealsFact meals={meals} isByWeight={!!weightKg} />}
      <WeekFact />
      <div>
        <dt>{t('progress.why.days')}</dt>
        <dd className="num">{t('progress.count', { n: days.filter((day) => day.logged).length, of: days.length })}</dd>
      </div>
    </dl>
  )
}
