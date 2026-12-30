import { useCallback, useEffect, useRef, useState } from 'react'
import { type Items, useItems } from '@/components/food/item/useItems'
import { type SheetFood, withLast } from '@/components/food/item/sheetFood'
import { barcodes } from '@/contracts/barcodes'
import type { Food } from '@/contracts/foods'
import { type BarcodeFormat, productCode } from '@/domain/barcode'
import { ApiError } from '@/page/api/ApiError'
import { ask } from '@/page/api/request'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'

const PATIENCE_MS = 15_000

export type Lookup =
  | { kind: 'idle' }
  | { kind: 'looking'; code: string }
  | { kind: 'missing'; code: string; isOffline: boolean }
  | { kind: 'unreadable' }
  | { kind: 'failed'; code: string; message: string }

interface Barcode {
  state: Lookup
  look: (raw: string, format?: BarcodeFormat) => Promise<void>
  reset: () => void
}

interface Scan {
  items: Items
  state: Lookup
  food: SheetFood | null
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
function useBarcode(onFood: (food: Food) => void): Barcode {
  const { t, user } = useApp()
  const { locale } = user
  const [state, setState] = useState<Lookup>({ kind: 'idle' })
  const isBusy = useRef(false)
  const latest = useRef(onFood)
  useEffect(() => {
    latest.current = onFood
  })

  const look = useCallback(
    async (raw: string, format?: BarcodeFormat) => {
      if (isBusy.current) return
      const code = productCode(raw, format)?.main
      if (!code) return setState({ kind: 'unreadable' })
      isBusy.current = true
      setState({ kind: 'looking', code })
      const patience = new AbortController()
      const timer = window.setTimeout(() => patience.abort(), PATIENCE_MS)
      try {
        const found = await lookUp({ raw, format }, patience.signal)
        if (found.kind === 'missing') return setState({ ...found, code })
        setState({ kind: 'idle' })
        latest.current(found.food)
      } catch (error) {
        if (error instanceof ApiError && error.code === 'invalid_barcode') return setState({ kind: 'unreadable' })
        const message = patience.signal.aborted ? t('food.tooSlow') : errorText(error, t, locale)
        setState({ kind: 'failed', code, message })
      } finally {
        window.clearTimeout(timer)
        isBusy.current = false
      }
    },
    [t, locale],
  )
  return { state, look, reset: () => setState({ kind: 'idle' }) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

interface ReadCode {
  raw: string
  format?: BarcodeFormat
}

type Found = { kind: 'food'; food: Food } | { kind: 'missing'; isOffline: boolean }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
async function lookUp({ raw, format }: ReadCode, signal: AbortSignal): Promise<Found> {
  const sent = {
    params: { code: raw.replace(/\s/g, '') },
    query: { format: format === 'unknown' ? undefined : format },
  }
  const answer = await ask(barcodes.get, sent, signal)
  if (answer.status === 'found') return { kind: 'food', food: answer.food }
  return { kind: 'missing', isOffline: answer.providerError !== null }
}
