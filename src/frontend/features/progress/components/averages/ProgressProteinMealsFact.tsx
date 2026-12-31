import type { ReactElement } from 'react'
import { UiInfoButton } from '@/frontend/components/ui'
import { tenths } from '@/shared/utils/numbers'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ProgressFact } from './ProgressFact'
import type { ProgressProteinMeals } from '@/frontend/features/progress/utils/charts/progressProteinMeals'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ProgressProteinMealsFactProps {
  meals: ProgressProteinMeals
  isByWeight: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ProgressProteinMealsFact({ meals, isByWeight }: ProgressProteinMealsFactProps): ReactElement {
  const { t, fmt } = useApp()
  const count = tenths(meals.count)
  const info = isByWeight ? 'progress.meals.info' : 'progress.meals.target.info'
  return (
    <ProgressFact
      name={t('progress.meals')}
      info={
        <UiInfoButton title={t('progress.meals')} wiki="protein-per-meal" more={t('common.readMore')}>
          <p>{t(info, { g: fmt.num(meals.per, 0) })}</p>
          <p className="text-14/1.42">{t('progress.meals.source')}</p>
        </UiInfoButton>
      }
    >
      {t('progress.count', { n: fmt.num(count, Number.isInteger(count) ? 0 : 1), of: meals.goal })}
    </ProgressFact>
  )
}
