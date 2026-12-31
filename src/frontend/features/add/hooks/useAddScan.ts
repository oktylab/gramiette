import { useState } from 'react'
import type { BarcodeFormat } from '@/shared/enums/barcode'
import type { Food } from '@/shared/schemas/foods/foods'
import { type FoodItems, useFoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import { type FoodSheetFood, withLast } from '@/frontend/utils/foods/foodSheetFood'
import { type AddLookup, useAddBarcode } from './useAddBarcode'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Scan {
  items: FoodItems
  state: AddLookup
  food: FoodSheetFood | null
  typed: string
  isTyping: boolean
  rearm: number
  open: (food: Food) => void
  type: (digits: string) => void
  startTyping: () => void
  look: (code: string, format?: BarcodeFormat) => Promise<void>
  next: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useAddScan(): Scan {
  const items = useFoodItems()
  const [found, setFound] = useState<Food | null>(null)
  const [typed, setTyped] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [rearm, setRearm] = useState(0)
  const { state, look, reset } = useAddBarcode(setFound)
  return {
    ...{ items, state, typed, isTyping, rearm, look, open: setFound },
    food: found && withLast(found, items.last),
    startTyping: () => setIsTyping(true),
    type: (digits) => {
      reset()
      setTyped(digits)
    },
    next: () => {
      setFound(null)
      reset()
      setTyped('')
      if (!isTyping) setRearm((count) => count + 1)
    },
  }
}
