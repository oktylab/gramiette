import { type ReactElement, useId } from 'react'
import type { Entry } from '@/shared/schemas/diary/diaryEntries'
import { UiSheet } from '@/frontend/components/ui'
import type { FoodEntrySource } from '@/frontend/utils/foods/foodEntry'
import type { FoodSheetFood } from '@/frontend/utils/foods/foodSheetFood'
import { FoodForm } from './FoodForm'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodSheetProps {
  isOpen: boolean
  onClose: () => void
  food: FoodSheetFood | null
  date: string
  meal: string
  entry?: Entry | undefined
  isPlaced?: boolean
  sourceKind?: FoodEntrySource | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodSheet({ isOpen, onClose, food, ...asked }: FoodSheetProps): ReactElement {
  const id = useId()
  const { entry, date, meal } = asked
  const key = [entry?.id, food?.foodId ?? food?.name, date, meal].join('|')
  return (
    <UiSheet isOpen={isOpen && !!food} onClose={onClose} labelledBy={id}>
      {food && <FoodForm key={key} food={food} onClose={onClose} headingId={id} {...asked} />}
    </UiSheet>
  )
}
