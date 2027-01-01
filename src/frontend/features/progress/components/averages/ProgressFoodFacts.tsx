import type { ReactElement } from 'react'
import type { History } from '@/shared/schemas/diary/history'
import { useProgressReadyEnergy } from '@/frontend/features/progress/hooks/useProgressReadyEnergy'
import { useApp } from '@/frontend/hooks/app/useApp'
import { progressProteinMeals } from '@/frontend/features/progress/utils/charts/progressProteinMeals'
import { ProgressProteinMealsFact } from './ProgressProteinMealsFact'
import { ProgressWeekFact } from './ProgressWeekFact'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressFoodFactsProps {
  history: History
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressFoodFacts({ history: { days, bodyWeights } }: ProgressFoodFactsProps): ReactElement {
  const { user } = useApp()
  const energy = useProgressReadyEnergy()
  const weightKg = energy?.body.trendKg ?? bodyWeights.at(-1)?.weightKg ?? null
  const meals = progressProteinMeals(days, weightKg, user.settings.mealSlots.length)
  return (
    <dl className="mt-20 grid gap-10 text-14">
      {meals && <ProgressProteinMealsFact meals={meals} isByWeight={!!weightKg} />}
      <ProgressWeekFact />
    </dl>
  )
}
