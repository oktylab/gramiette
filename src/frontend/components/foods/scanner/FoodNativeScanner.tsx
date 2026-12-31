import { type ReactElement, useEffect, useEffectEvent, useState } from 'react'
import { UiEmpty, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodScanner } from '@/frontend/schemas/foods/foodScanner'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { scanCancelled, scanNative } from '@/frontend/services/phone/phoneScanner'
import { FoodCodeText } from './FoodCodeText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNativeScannerProps extends FoodScanner {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNativeScanner(props: FoodNativeScannerProps): ReactElement {
  const { onDetected, isPaused, rearm = 0, onClose, onOpenKeys, isPart, children } = props
  const { t } = useApp()
  const [hasFailed, setHasFailed] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  async function scan(): Promise<void> {
    setIsOpen(true)
    setHasFailed(false)
    try {
      const labels = { light: t('food.camera.light'), turn: t('food.camera.turn') }
      const found = await scanNative(onOpenKeys ? { ...labels, type: t('food.typeCode') } : labels)
      if (found === 'type') return onOpenKeys?.()
      if (!found) return
      phoneHaptics.feel('done')
      onDetected(found.code, found.format)
    } catch (error) {
      if (scanCancelled(error)) onClose?.()
      else setHasFailed(true)
    } finally {
      setIsOpen(false)
    }
  }

  const scanAgain = useEffectEvent(() => {
    if (!isPaused) void scan()
  })
  useEffect(() => queueMicrotask(scanAgain), [rearm])
  const button = (
    <UiButton icon={isPart ? 'barcode' : undefined} isOff={isOpen || isPaused} onClick={() => void scan()}>
      {t('food.camera.open')}
    </UiButton>
  )
  if (isPart) {
    return (
      <>
        {children}
        {hasFailed && <FoodCodeText text={t('food.camera.denied')} />}
        {button}
      </>
    )
  }
  return (
    <UiEmpty
      icon={hasFailed ? 'camera' : 'barcode'}
      title={t(hasFailed ? 'food.camera.denied' : 'food.scan')}
      action={button}
    />
  )
}
