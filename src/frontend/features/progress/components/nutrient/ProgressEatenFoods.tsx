import type { ReactElement } from 'react'
import { UiRow, UiSection } from '@/frontend/components/ui'
import type { NutrientSources } from '@/shared/schemas/nutrients/nutrients'
import { nutrientAmount } from '@/frontend/features/progress/utils/charts/progressAmountColumns'
import { useApp } from '@/frontend/hooks/app/useApp'
import { PROGRESS_FOODS } from '@/frontend/features/progress/config/progress'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressEatenFoodsProps {
  foods: NutrientSources['mine']
  unit: string
  onOpen: (foodId: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressEatenFoods({ foods, unit, onOpen }: ProgressEatenFoodsProps): ReactElement {
  const { t, fmt } = useApp()
  return (
    <UiSection title={t('progress.nutr.mine')}>
      {foods.slice(0, PROGRESS_FOODS.few).map(({ foodId, name, times, perPortion }) => (
        <UiRow
          key={foodId ?? name}
          title={<span className="line-clamp-2">{name}</span>}
          subtitle={t(times === 1 ? 'progress.nutr.portion.one' : 'progress.nutr.portion', { n: times })}
          value={nutrientAmount(perPortion, unit, fmt)}
          hasChevron={!!foodId}
          onClick={foodId ? () => onOpen(foodId) : undefined}
        />
      ))}
    </UiSection>
  )
}
