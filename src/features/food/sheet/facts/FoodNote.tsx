'use client'
import Link from 'next/link'
import type { ReactElement } from 'react'
import type { SheetFood } from '@/components/food'
import { useApp } from '@/page/app/useApp'
import { noteOf } from './noteOf'

export function FoodNote({ food }: { food: SheetFood }): ReactElement | null {
  const { t } = useApp()
  const note = noteOf(food)
  if (!note) return null
  return (
    <div className="fnote" role="note">
      <span>{t(note)}</span>
      {food.foodId && food.basis.basisUnit !== 'serving' && (
        <Link className="btn sm" href={`/contribute?copy=${food.foodId}`}>
          {t('food.note.fix')}
        </Link>
      )}
    </div>
  )
}
