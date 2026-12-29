import { useRef, useState } from 'react'
import { barcodes } from '@/contracts/barcodes'
import type { Food } from '@/contracts/foods'
import { type BarcodeFormat, productCode } from '@/domain/barcode'
import { ask } from '@/page/api/ask'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'
import { AGAIN_MS } from './useScannedFood.const'

interface ScannedFood {
  find: (code: string, format?: BarcodeFormat) => Promise<void>
  /** for the scanner: changes when the same code may be read again */
  rearm: number
}

export function useScannedFood(onFood: (food: Food) => void): ScannedFood {
  const { t } = useApp()
  const [rearm, setRearm] = useState(0)
  const isBusy = useRef(false)

  function fail(text: string): void {
    toast(text, { bad: true })
    window.setTimeout(() => setRearm((times) => times + 1), AGAIN_MS)
  }

  async function find(text: string, format?: BarcodeFormat): Promise<void> {
    const code = productCode(text, format)?.main
    if (isBusy.current || !code) return
    isBusy.current = true
    try {
      const answer = await ask(barcodes.get, { params: { code }, query: { format } })
      if (answer.status === 'found') onFood(answer.food)
      else fail(t('food.notInDatabase'))
    } catch (error) {
      fail(errorText(error, t))
    } finally {
      isBusy.current = false
    }
  }

  return { find, rearm }
}
