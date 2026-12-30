import { useState } from 'react'
import { type Items, type SheetFood, useItems } from '@/components/food'
import type { Food } from '@/contracts/foods'
import type { BarcodeFormat } from '@/domain/barcode'
import { withLast } from '@/features/food/sheet/amount/withLast'
import { type Lookup, useBarcode } from './useBarcode'

interface Scan {
  items: Items
  state: Lookup
  /** the one that was found, on its sheet */
  food: SheetFood | null
  typed: string
  /** by hand instead of with the camera */
  isTyping: boolean
  /** changes when the camera is to open again */
  rearm: number
  open: (food: Food) => void
  type: (digits: string) => void
  startTyping: () => void
  look: (code: string, format?: BarcodeFormat) => Promise<void>
  /** after the sheet was closed: another code, the same way as before */
  next: () => void
}

export function useScan(): Scan {
  const items = useItems()
  const [food, setFood] = useState<SheetFood | null>(null)
  const [typed, setTyped] = useState('')
  const [isTyping, setTyping] = useState(false)
  const [rearm, setRearm] = useState(0)
  const open = (found: Food): void => setFood(withLast(found, items))
  const { state, look, reset } = useBarcode(open)
  return {
    ...{ items, state, food, typed, isTyping, rearm, open, look },
    startTyping: () => setTyping(true),
    type: (digits) => {
      reset()
      setTyped(digits)
    },
    next: () => {
      setFood(null)
      reset()
      setTyped('')
      if (!isTyping) setRearm((count) => count + 1)
    },
  }
}
