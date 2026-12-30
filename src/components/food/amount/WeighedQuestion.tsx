import type { ReactElement, ReactNode } from 'react'
import { Segmented } from '@/components/ui'
import type { NutritionBasis } from '@/domain/food'
import { useApp } from '@/page/app/useApp'
import { type Weighed, weighedAs } from './weighed'

interface WeighedQuestionProps {
  basis: NutritionBasis
  value: Weighed
  onChange: (value: Weighed) => void
  typeIn: ReactNode
}

export function WeighedQuestion({ basis, value, onChange, typeIn }: WeighedQuestionProps): ReactElement {
  const { t } = useApp()
  const kind = weighedAs(basis)
  return (
    <div className="fweigh">
      <span className="fweigh-q">{t('food.weigh')}</span>
      <Segmented
        label={t('food.weigh')}
        value={value}
        onChange={onChange}
        options={[
          { value: 'sold', label: t(`food.weigh.${kind}.sold`) },
          { value: 'prepared', label: t(`food.weigh.${kind}.made`) },
        ]}
      />
      {value === 'sold' && (
        <div className="fnote" role="status">
          <span>{t(`food.weigh.${kind}.none.why`)}</span>
          {typeIn}
        </div>
      )}
    </div>
  )
}
