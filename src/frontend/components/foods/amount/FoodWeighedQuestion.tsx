import type { ReactElement, ReactNode } from 'react'
import { FoodHint } from '@/frontend/components/foods/facts/FoodHint'
import { UiChoice } from '@/frontend/components/ui'
import type { NutritionBasis } from '@/shared/schemas/foods/food'
import { useApp } from '@/frontend/hooks/app/useApp'
import { type FoodWeighed, weighedAs } from '@/frontend/utils/foods/foodWeighed'
import { uiChoices } from '@/frontend/utils/ui/uiChoices'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodWeighedQuestionProps {
  basis: NutritionBasis
  value: FoodWeighed
  onChange: (value: FoodWeighed) => void
  typeIn: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodWeighedQuestion({ basis, value, onChange, typeIn }: FoodWeighedQuestionProps): ReactElement {
  const { t } = useApp()
  const kind = weighedAs(basis)
  return (
    <div className="grid gap-10 [--choice:min(0.9375rem,7.4vw)]">
      <span className="font-550">{t('food.weigh')}</span>
      <UiChoice
        label={t('food.weigh')}
        options={uiChoices(
          [
            { value: 'sold', label: t(`food.weigh.${kind}.sold`) },
            { value: 'prepared', label: t(`food.weigh.${kind}.made`) },
          ],
          value,
          onChange,
        )}
      />
      {value === 'sold' && (
        <FoodHint canWrap role="status" text={t(`food.weigh.${kind}.none.why`)}>
          {typeIn}
        </FoodHint>
      )}
    </div>
  )
}
