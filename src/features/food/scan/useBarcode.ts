import { useCallback, useEffect, useRef, useState } from 'react'
import type { Food } from '@/contracts/foods'
import type { Supplement } from '@/contracts/supplements'
import { type BarcodeFormat, productCode } from '@/domain/barcode'
import { ApiError } from '@/page/api/ApiError'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'
import { lookUp } from './lookUp'

const PATIENCE_MS = 15_000

// Unreadable is no barcode at all: trying again changes nothing.
export type Lookup =
  | { kind: 'idle' }
  | { kind: 'looking'; code: string }
  | { kind: 'missing'; code: string; supplement: Supplement | null; isOffline: boolean }
  | { kind: 'unreadable' }
  | { kind: 'failed'; code: string; message: string }

interface Barcode {
  state: Lookup
  look: (raw: string, format?: BarcodeFormat) => Promise<void>
  reset: () => void
}

export function useBarcode(onFood: (food: Food) => void): Barcode {
  const { t, user } = useApp()
  const { locale } = user
  const [state, setState] = useState<Lookup>({ kind: 'idle' })
  const isBusy = useRef(false)
  // The camera keeps the first `look` it was given, so that one has to find the newest `onFood`.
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
        const found = await lookUp({ raw, code, format }, patience.signal)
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
