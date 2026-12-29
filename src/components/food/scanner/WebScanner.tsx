import { type ReactElement, useEffect, useRef } from 'react'
import type { BarcodeFormat } from '@/domain/barcode'
import { useApp } from '@/page/app/useApp'
import { haptic } from '@/page/native/haptics'
import type { ScannerProps } from './BarcodeScanner'
import { CameraView } from './CameraView'

// The scanner of a browser.
export function WebScanner({ onDetected, paused, rearm = 0, children }: ScannerProps): ReactElement {
  const { t } = useApp()
  const video = useRef<HTMLVideoElement>(null)
  const lastCode = useRef('')
  useEffect(() => {
    lastCode.current = ''
  }, [rearm])

  // A code is seen many times a second while the camera rests on it.
  function tell(code: string, format: BarcodeFormat): void {
    if (paused || code === lastCode.current) return
    lastCode.current = code
    haptic('done')
    onDetected(code, format)
  }

  return (
    <CameraView label={t('food.scan')} video={video} onCode={tell} note={children}>
      <i aria-hidden="true" />
      {children && (
        <div className="scan-n" role="status">
          {children}
        </div>
      )}
    </CameraView>
  )
}
