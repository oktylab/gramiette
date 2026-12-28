import { useRef, useState } from 'react'
import { supplements } from '@/contracts/supplements'
import { ApiError } from '@/page/api/ApiError'
import { ask } from '@/page/api/ask'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { errorText } from '@/page/format/errorText'

export interface ScannedCode {
  isScanning: boolean
  toggle: () => void
  /** a code nobody knows yet */
  unknown: string | null
  forget: () => void
  look: (code: string) => Promise<void>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useScannedCode(onPick: (supplementId: string) => void): ScannedCode {
  const { t } = useApp()
  const [isScanning, setScanning] = useState(false)
  const [unknown, setUnknown] = useState<string | null>(null)
  // The camera reports a code again and again while it is looked up.
  const isLooking = useRef(false)

  async function look(code: string): Promise<void> {
    if (isLooking.current) return
    isLooking.current = true
    try {
      const { supplement } = await ask(supplements.byBarcode, { params: { code } })
      onPick(supplement.id)
    } catch (error) {
      if (isUnknown(error)) setUnknown(code)
      else toast(errorText(error, t), { bad: true })
      setScanning(false)
    } finally {
      isLooking.current = false
    }
  }

  return {
    isScanning,
    toggle: () => {
      setScanning(!isScanning)
      setUnknown(null)
    },
    unknown,
    forget: () => setUnknown(null),
    look,
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isUnknown(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}
