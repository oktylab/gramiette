import { type ReactElement, useRef, useState } from 'react'
import { BarcodeScanner } from '@/components/food/scanner/BarcodeScanner'
import { barcodes } from '@/contracts/barcodes'
import type { Food } from '@/contracts/foods'
import { type BarcodeFormat, productCode } from '@/domain/barcode'
import { ask } from '@/page/api/request'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'

const AGAIN_MS = 1500

interface ScanPaneProps {
  onFood: (food: Food) => void
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ScanPane({ onFood, onClose }: ScanPaneProps): ReactElement {
  const { find, rearm } = useScannedFood(onFood)
  return (
    <BarcodeScanner
      onClose={onClose}
      onDetected={(code, format) => void find(code, format)}
      paused={false}
      rearm={rearm}
    />
  )
}

interface ScannedFood {
  find: (code: string, format?: BarcodeFormat) => Promise<void>
  rearm: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useScannedFood(onFood: (food: Food) => void): ScannedFood {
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
