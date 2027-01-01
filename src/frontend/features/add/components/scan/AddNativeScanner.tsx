import { type ReactElement, useState } from 'react'
import { UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodCamera } from '@/frontend/hooks/foods/picture/useFoodCamera'
import type { FoodScanner } from '@/frontend/schemas/foods/foodScanner'
import { AddCodeText } from '@/frontend/features/add/components/scan/AddCodeText'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AddNativeScannerProps extends FoodScanner {
  onOpenKeys: () => void
  isDenied: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function AddNativeScanner(props: AddNativeScannerProps): ReactElement {
  const { onDetected, isPaused, onOpenKeys, children } = props
  const { t } = useApp()
  const take = useFoodCamera(true)
  const [isDenied, setIsDenied] = useState(props.isDenied)

  async function scan(): Promise<void> {
    const scanned = await take()
    setIsDenied(scanned === 'denied')
    if (scanned === 'type') onOpenKeys()
    else if (scanned && scanned !== 'denied') onDetected(scanned.code, scanned.format)
  }

  return (
    <>
      {children}
      {isDenied && <AddCodeText text={t('food.camera.denied')} />}
      <UiButton icon="barcode" isOff={isPaused} onClick={() => void scan()}>
        {t('food.camera.open')}
      </UiButton>
    </>
  )
}
