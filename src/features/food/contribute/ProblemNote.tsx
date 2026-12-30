'use client'
import type { ReactElement } from 'react'
import { useApp } from '@/page/app/useApp'

interface ProblemNoteProps {
  text: string
  /** the food that has this barcode already */
  foodId?: string
  onShow: (foodId: string) => void
}

export function ProblemNote({ text, foodId, onShow }: ProblemNoteProps): ReactElement {
  const { t } = useApp()
  return (
    <div className="fnote" role="alert">
      <span>{text}</span>
      {foodId && (
        <button type="button" className="btn sm" onClick={() => onShow(foodId)}>
          {t('food.show')}
        </button>
      )}
    </div>
  )
}
