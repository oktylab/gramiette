'use client'
import type { ReactElement } from 'react'
import type { SavedMeal, Where } from '@/components/food'
import { Sheet } from '@/components/ui'
import { MealForm } from './MealForm'

interface MealSheetProps {
  meal: SavedMeal | null
  at: Where
  /** given where nothing else on the screen says where it goes */
  onAt?: (at: Where) => void
  onClose: () => void
}

export function MealSheet({ meal, onClose, ...rest }: MealSheetProps): ReactElement {
  return (
    <Sheet open={!!meal} onClose={onClose} title={meal?.name}>
      {meal && <MealForm key={meal.id} meal={meal} onClose={onClose} {...rest} />}
    </Sheet>
  )
}
