'use client'
import { type ReactElement, useRef } from 'react'
import { CameraView } from '@/components/food/scanner/CameraView'
import { Sheet } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

interface PhotoSheetProps {
  open: boolean
  onClose: () => void
  onShot: (video: HTMLVideoElement) => void
}

// The camera of a browser, for a photo. The Android app has a full screen of its own for it.
export function PhotoSheet({ open, onClose, onShot }: PhotoSheetProps): ReactElement {
  const { t } = useApp()
  const video = useRef<HTMLVideoElement>(null)
  return (
    <Sheet open={open} onClose={onClose} title={t('food.photo')}>
      <CameraView label={t('food.photo')} video={video}>
        <button
          type="button"
          className="scan-b shutter"
          aria-label={t('food.photo.take')}
          onClick={() => video.current && onShot(video.current)}
        />
      </CameraView>
    </Sheet>
  )
}
