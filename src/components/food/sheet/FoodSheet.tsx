'use client'
import { type ReactElement, useId } from 'react'
import type { EntrySource } from '@/components/food/log/entry'
import type { SheetFood } from '@/components/food/item/sheetFood'
import { Sheet } from '@/components/ui'
import type { Entry } from '@/contracts/diaryEntries'
import { FoodForm } from './FoodForm'

interface FoodSheetProps {
  open: boolean
  onClose: () => void
  food: SheetFood | null
  date: string
  meal: string
  entry?: Entry
  placed?: boolean
  sourceKind?: EntrySource
}

interface Asked {
  food: SheetFood
  entry?: Entry
  date: string
  meal: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodSheet({ open, onClose, food, ...asked }: FoodSheetProps): ReactElement {
  const id = useId()
  return (
    <Sheet open={open && !!food} onClose={onClose} labelledBy={id}>
      {food && <FoodForm key={formKey({ food, ...asked })} food={food} onClose={onClose} headingId={id} {...asked} />}
    </Sheet>
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function formKey({ food, entry, date, meal }: Asked): string {
  return [entry?.id, food.foodId ?? food.recipeId ?? food.name, date, meal].join('|')
}
