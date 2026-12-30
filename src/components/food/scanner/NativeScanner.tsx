import { type ReactElement, useEffect, useEffectEvent, useState } from 'react'
import { Empty, Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'
import { scanCancelled, scanNative } from '@/page/native/nativeScan'
import type { ScannerProps } from './BarcodeScanner'

// Opens the scanner of the Android app by itself, and again when `rearm` changes.
export function NativeScanner({
  onDetected,
  paused,
  rearm = 0,
  onClose,
  onType,
  isPart,
  children,
}: ScannerProps): ReactElement {
  const { t } = useApp()
  const [hasFailed, setHasFailed] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  async function scan(): Promise<void> {
    setIsOpen(true)
    setHasFailed(false)
    try {
      const labels = { light: t('food.camera.light'), turn: t('food.camera.turn') }
      const found = await scanNative(onType ? { ...labels, type: t('food.typeCode') } : labels)
      if (found === 'type') return onType?.()
      if (!found) return
      haptic('done')
      onDetected(found.code, found.format)
    } catch (error) {
      if (scanCancelled(error)) onClose?.()
      else setHasFailed(true)
    } finally {
      setIsOpen(false)
    }
  }

  const scanAgain = useEffectEvent(() => {
    if (!paused) void scan()
  })
  // In a turn of its own, because an effect must not draw.
  useEffect(() => queueMicrotask(scanAgain), [rearm])

  const button = (
    <button type="button" className="btn" disabled={isOpen || paused} onClick={() => void scan()}>
      {isPart && <Icon name="barcode" />}
      {t('food.camera.open')}
    </button>
  )
  if (isPart) {
    return (
      <>
        {children}
        {hasFailed && <p className="code-why">{t('food.camera.denied')}</p>}
        {button}
      </>
    )
  }
  return (
    <Empty
      icon={hasFailed ? 'camera' : 'barcode'}
      title={t(hasFailed ? 'food.camera.denied' : 'food.scan')}
      action={button}
    />
  )
}
