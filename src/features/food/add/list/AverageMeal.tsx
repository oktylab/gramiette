'use client'
import type { ReactElement } from 'react'
import type { NewEntry, Where } from '@/components/food'
import { Icon } from '@/components/ui'
import { diary } from '@/contracts/diary'
import type { NutrientMap } from '@/domain/nutrients'
import { useAnswer } from '@/page/api/useAnswer'
import { useApp } from '@/page/app/useApp'
import { mealName } from '@/page/format/mealName'

interface AverageMealProps {
  at: Where
  isBusy: boolean
  onAdd: (snapshot: NonNullable<NewEntry['snapshot']>) => void
}

export function AverageMeal({ at, isBusy, onAdd }: AverageMealProps): ReactElement | null {
  const { t, fmt, user } = useApp()
  const { date, meal } = at
  const nutrients = useAnswer(diary.average, meal === 'drinks' ? null : { query: { date, meal } }).data?.nutrients
  if (nutrients?.energy === undefined) return null

  const add = (average: NutrientMap): void =>
    onAdd({
      name: t('food.average', { meal: mealName(user, meal, t) }),
      source: 'average',
      sourceId: meal,
      basisUnit: 'serving',
      nutrients: average,
      servings: [{ id: 'entry', label: 'portion', quantity: 1, unit: 'serving' }],
      defaultServingId: 'entry',
    })
  return (
    <button type="button" className="btn sm" disabled={isBusy} onClick={() => add(nutrients)}>
      <Icon name="plus" />
      {t('food.averageMeal', { v: fmt.energyNum(nutrients.energy) })}
    </button>
  )
}
