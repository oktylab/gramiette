import { type ReactElement, useEffect, useRef } from 'react'
import type { BarcodeFormat } from '@/domain/barcode'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/device'
import type { ScannerProps } from './BarcodeScanner'
import { CameraView } from './CameraView'

export function WebScanner({ onDetected, paused, rearm = 0, isPart, children }: ScannerProps): ReactElement {
  const { t } = useApp()
  const video = useRef<HTMLVideoElement>(null)
  const lastCode = useRef('')
  useEffect(() => {
    lastCode.current = ''
  }, [rearm])

  function tell(code: string, format: BarcodeFormat): void {
    if (paused || code === lastCode.current) return
    lastCode.current = code
    haptic('done')
    onDetected(code, format)
  }

  return (
    <>
      <CameraView label={t('food.scan')} video={video} onCode={tell}>
        <i aria-hidden="true" />
      </CameraView>
      {isPart && children}
    </>
  )
}
