import { useEffect, useEffectEvent, useState } from 'react'
import { type BarcodeFormat, SCANNED_FORMATS } from '@/shared/enums/barcode'
import type { Food } from '@/shared/schemas/foods/foods'
import { type FoodItems, useFoodItems } from '@/frontend/hooks/foods/item/useFoodItems'
import { type FoodSheetFood, withLast } from '@/frontend/utils/foods/foodSheetFood'
import { useAppQuery } from '@/frontend/hooks/app/useAppQuery'
import { goBack } from '@/frontend/services/navigation/navigationGoBack'
import { type AddLookup, useAddBarcode } from './useAddBarcode'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Scan {
  items: FoodItems
  state: AddLookup
  food: FoodSheetFood | null
  typed: string
  isTyping: boolean
  isDenied: boolean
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
  const query = useAppQuery()
  const [scanned, setScanned] = useState(query.get('code'))
  const [isTyping, setIsTyping] = useState(query.get('how') === 'type')
  const [rearm, setRearm] = useState(0)
  const { state, look, reset } = useAddBarcode(setFound)

  const lookUpScanned = useEffectEvent(() => {
    if (scanned)
      void look(
        scanned,
        SCANNED_FORMATS.find((format) => format === query.get('format')),
      )
  })
  useEffect(() => lookUpScanned(), [])

  function forget(): void {
    setScanned(null)
    reset()
  }

  return {
    ...{ items, state, typed, isTyping, rearm },
    look: (code, format) => {
      setScanned(null)
      return look(code, format)
    },
    open: (food) => {
      setScanned(null)
      setFound(food)
    },
    isDenied: query.get('how') === 'denied',
    food: found && withLast(found, items.last),
    startTyping: () => setIsTyping(true),
    type: (digits) => {
      forget()
      setTyped(digits)
    },
    next: () => {
      if (scanned) return goBack()
      setFound(null)
      forget()
      setTyped('')
      setRearm((count) => count + 1)
    },
  }
}
