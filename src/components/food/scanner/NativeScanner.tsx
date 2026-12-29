import { type ReactElement, useEffect, useEffectEvent, useState } from 'react'
import { Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'
import { scanCancelled, scanNative } from '@/page/native/nativeScan'
import type { ScannerProps } from './BarcodeScanner'

// Opens the scanner of the Android app by itself, and again when `rearm` changes.
export function NativeScanner({ onDetected, paused, rearm = 0, children }: ScannerProps): ReactElement {
  const { t } = useApp()
  const [hasFailed, setHasFailed] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  async function scan(): Promise<void> {
    setIsOpen(true)
    setHasFailed(false)
    try {
      const found = await scanNative({ light: t('food.camera.light'), turn: t('food.camera.turn') })
      if (!found) return
      haptic('done')
      onDetected(found.code, found.format)
    } catch (error) {
      if (!scanCancelled(error)) setHasFailed(true)
    } finally {
      setIsOpen(false)
    }
  }

  const scanAgain = useEffectEvent(() => {
    if (!paused) void scan()
  })
  // In a turn of its own, because an effect must not draw.
  useEffect(() => queueMicrotask(scanAgain), [rearm])

  return (
    <Empty
      icon={hasFailed ? 'camera' : 'barcode'}
      title={hasFailed ? t('food.camera.denied') : (children ?? t('food.scan'))}
      action={
        <button type="button" className="btn primary" disabled={isOpen || paused} onClick={() => void scan()}>
          {t('food.camera.open')}
        </button>
      }
    />
  )
}
