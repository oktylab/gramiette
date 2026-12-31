import { type ReactElement, useState } from 'react'
import { UiRow, UiSection, UiChoice } from '@/frontend/components/ui'
import type { NutrientSources } from '@/shared/schemas/nutrients/nutrients'
import type { SourcePortion } from '@/shared/enums/nutrients'
import { nutrientAmount } from '@/frontend/features/progress/utils/charts/progressAmountColumns'
import { useApp } from '@/frontend/hooks/app/useApp'
import { foodName } from '@/frontend/utils/format/formatFoodName'
import { PROGRESS_FOODS } from '@/frontend/features/progress/config/progress'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressRichFoodsProps {
  foods: NutrientSources['catalogue']
  unit: string
  per: SourcePortion
  onPickPer: (per: SourcePortion) => void
  onOpen: (foodId: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressRichFoods({ foods, unit, per, onPickPer, onOpen }: ProgressRichFoodsProps): ReactElement {
  const { t, fmt, user } = useApp()
  const [isWhole, setIsWhole] = useState(false)
  const choice = (
    <UiChoice
      label={t('progress.nutr.rich')}
      options={uiChoices(
        [
          { value: '100g', label: '100 g' },
          { value: '100kcal', label: '100 kcal' },
        ],
        per,
        onPickPer,
      )}
    />
  )
  return (
    <UiSection title={t('progress.nutr.rich')} action={choice}>
      {(isWhole ? foods : foods.slice(0, PROGRESS_FOODS.few)).map((food) => (
        <UiRow
          key={food.id}
          title={<span className="line-clamp-2">{foodName(food, user.locale)}</span>}
          value={nutrientAmount(
            per === '100kcal' && food.energy ? (food.amount / food.energy) * 100 : food.amount,
            unit,
            fmt,
          )}
          hasChevron
          onClick={() => onOpen(food.id)}
        />
      ))}
      {!isWhole && foods.length > PROGRESS_FOODS.few && (
        <UiRow title={t('progress.showAll')} onClick={() => setIsWhole(true)} />
      )}
    </UiSection>
  )
}
