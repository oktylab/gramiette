'use client'
import type { ReactElement } from 'react'
import { Info } from '@/components/ui'
import { tenths } from '@/domain/numbers'
import { useApp } from '@/page/app/useApp'
import type { ProteinMeals } from './proteinMeals'

interface ProteinMealsFactProps {
  meals: ProteinMeals
  /** what is enough comes from the body weight, not from the target */
  isByWeight: boolean
}

export function ProteinMealsFact({ meals, isByWeight }: ProteinMealsFactProps): ReactElement {
  const { t, fmt } = useApp()
  const count = tenths(meals.count)
  const info = isByWeight ? 'progress.meals.info' : 'progress.meals.target.info'
  return (
    <div>
      <dt>
        {t('progress.meals')}
        <Info title={t('progress.meals')} wiki="protein-per-meal" more={t('wiki.readMore')}>
          <p>{t(info, { g: fmt.num(meals.per, 0) })}</p>
          <p className="small">{t('progress.meals.source')}</p>
        </Info>
      </dt>
      <dd className="num">
        {t('progress.count', { n: fmt.num(count, Number.isInteger(count) ? 0 : 1), of: meals.goal })}
      </dd>
    </div>
  )
}
