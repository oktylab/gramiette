import { useMutation } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { BarcodeFormat } from '@/shared/enums/barcode'
import type { Food } from '@/shared/schemas/foods/foods'
import { productCode } from '@/shared/utils/barcode'
import { useApp } from '@/frontend/hooks/app/useApp'
import { ApiError } from '@/frontend/services/api/ApiError'
import { apiErrorText } from '@/frontend/services/api/apiErrorText'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type AddLookup =
  | { kind: 'idle' }
  | { kind: 'looking'; code: string }
  | { kind: 'missing'; code: string; isOffline: boolean }
  | { kind: 'unreadable' }
  | { kind: 'failed'; code: string; message: string }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface BarcodeLookup {
  state: AddLookup
  look: (raw: string, format?: BarcodeFormat) => Promise<void>
  reset: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useAddBarcode(onFood: (food: Food) => void): BarcodeLookup {
  const { t, user } = useApp()
  const [state, setState] = useState<AddLookup>({ kind: 'idle' })
  const isBusy = useRef(false)
  const { mutateAsync: findByCode } = useMutation(foodMutations.findByCode({ isQuiet: true }))

  async function look(raw: string, format?: BarcodeFormat): Promise<void> {
    if (isBusy.current) return
    const code = productCode(raw, format)?.main
    if (!code) return setState({ kind: 'unreadable' })
    isBusy.current = true
    setState({ kind: 'looking', code })
    const signal = AbortSignal.timeout(15_000)
    try {
      const { food, isOffline } = await findByCode({ code: raw, format, signal })
      if (!food) return setState({ kind: 'missing', isOffline, code })
      setState({ kind: 'idle' })
      onFood(food)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'invalid_barcode') return setState({ kind: 'unreadable' })
      const message = signal.aborted ? t('food.tooSlow') : apiErrorText(error, t, user.locale)
      setState({ kind: 'failed', code, message })
    } finally {
      isBusy.current = false
    }
  }

  return { state, look, reset: () => setState({ kind: 'idle' }) }
}
