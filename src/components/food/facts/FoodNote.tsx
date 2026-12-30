'use client'
import type { ReactElement } from 'react'
import type { SheetFood } from '@/components/food/item/sheetFood'
import { PageLink } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { noteOf } from './foodFacts'

export function FoodNote({ food }: { food: SheetFood }): ReactElement | null {
  const { t } = useApp()
  const note = noteOf(food)
  if (!note) return null
  return (
    <div className="fnote" role="note">
      <span>{t(note)}</span>
      {food.foodId && food.basis.basisUnit !== 'serving' && (
        <PageLink className="btn sm" href={`/contribute?copy=${food.foodId}`}>
          {t('food.note.fix')}
        </PageLink>
      )}
    </div>
  )
}
