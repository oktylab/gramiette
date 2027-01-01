import { useSuspenseQueries } from '@tanstack/react-query'
import type { ReactElement } from 'react'
import { DRINKS_SLOT } from '@/shared/config/settings/meals'
import { UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodNewEntry, FoodWhere } from '@/frontend/utils/foods/foodEntry'
import { formatMealName } from '@/frontend/utils/format/formatMealName'
import { diaryQueries } from '@/frontend/queries/diaryQueries'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddAverageButtonProps {
  at: FoodWhere
  isBusy: boolean
  onAdd: (snapshot: NonNullable<FoodNewEntry['snapshot']>) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddAverageButton({ at, isBusy, onAdd }: AddAverageButtonProps): ReactElement | null {
  const { t, fmt, user } = useApp()
  const { date, meal } = at
  const [average] = useSuspenseQueries({
    queries: (meal === DRINKS_SLOT ? [] : [meal]).map((slot) => diaryQueries.average(date, slot)),
  })
  const nutrients = average?.data.nutrients
  if (nutrients?.energy === undefined) return null
  const snapshot = {
    name: t('food.average', { meal: formatMealName(user, meal, t) }),
    source: 'average',
    sourceId: meal,
    basisUnit: 'serving' as const,
    nutrients,
    servings: [{ id: 'entry', label: 'portion', quantity: 1, unit: 'serving' as const }],
    defaultServingId: 'entry',
  }
  return (
    <UiButton size="small" icon="plus" isOff={isBusy} onClick={() => onAdd(snapshot)}>
      {t('food.averageMeal', { v: fmt.energyNum(nutrients.energy) })}
    </UiButton>
  )
}
