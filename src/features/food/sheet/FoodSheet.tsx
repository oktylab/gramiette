'use client'
import { type ReactElement, useId } from 'react'
import type { EntrySource, SheetFood } from '@/components/food'
import { Sheet } from '@/components/ui'
import type { Entry } from '@/contracts/diaryEntries'
import { FoodForm } from './FoodForm'
import { formKey } from './formKey'

interface FoodSheetProps {
  open: boolean
  onClose: () => void
  food: SheetFood | null
  date: string
  meal: string
  /** given: it changes this entry instead of adding one */
  entry?: Entry
  /** the screen under it says which meal and day */
  placed?: boolean
  sourceKind?: EntrySource
}

export function FoodSheet({ open, onClose, food, ...asked }: FoodSheetProps): ReactElement {
  const id = useId()
  return (
    <Sheet open={open && !!food} onClose={onClose} labelledBy={id}>
      {food && <FoodForm key={formKey({ food, ...asked })} food={food} onClose={onClose} headingId={id} {...asked} />}
    </Sheet>
  )
}
