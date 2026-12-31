import { type ReactElement, useEffect, useRef } from 'react'
import type { BarcodeFormat } from '@/shared/enums/barcode'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { FoodScanner } from '@/frontend/schemas/foods/foodScanner'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { FoodCameraView } from './FoodCameraView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodWebScannerProps extends FoodScanner {}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodWebScanner({
  onDetected,
  isPaused,
  rearm = 0,
  isPart,
  children,
}: FoodWebScannerProps): ReactElement {
  const { t } = useApp()
  const video = useRef<HTMLVideoElement>(null)
  const lastCode = useRef('')
  useEffect(() => {
    lastCode.current = ''
  }, [rearm])

  function tell(code: string, format: BarcodeFormat): void {
    if (isPaused || code === lastCode.current) return
    lastCode.current = code
    phoneHaptics.feel('done')
    onDetected(code, format)
  }

  return (
    <>
      <FoodCameraView look={isPart ? 'page' : 'sheet'} label={t('food.scan')} video={video} onCode={tell}>
        <i
          className="pointer-events-none absolute inset-0 m-auto h-[34%] min-h-96 w-[78%] rounded-[22px] shadow-scan"
          aria-hidden="true"
        />
      </FoodCameraView>
      {isPart && children}
    </>
  )
}
