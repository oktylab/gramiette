import { useState } from 'react'
import { photos } from '@/contracts/photos'
import { photoAddress } from '@/domain/photos'
import { ask } from '@/page/api/ask'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { hasPlugin } from '@/page/native/native'
import { photoNative } from '@/page/native/nativePhoto'
import { scanCancelled } from '@/page/native/nativeScan'
import { shrink, shrinkFile } from '@/page/photo/shrink'
import { photoProblem } from './photoProblem'

interface PhotoActs {
  isShooting: boolean
  take: () => void
  shoot: (video: HTMLVideoElement) => void
  choose: (file: Blob) => void
  close: () => void
}

// It is saved as soon as it is there; one whose form is left without saving goes at a later start.
export function usePhoto(onChange: (address: string) => void): PhotoActs {
  const { t } = useApp()
  const [isShooting, setShooting] = useState(false)

  async function keep(make: () => string | Promise<string>): Promise<void> {
    try {
      const { id } = await ask(photos.save, { body: { data: await make() } })
      onChange(photoAddress(id))
    } catch (error) {
      if (!scanCancelled(error)) toast(t(photoProblem(error)), { bad: true })
    }
  }

  function take(): void {
    if (!hasPlugin('BarcodeScanner')) return setShooting(true)
    const labels = { light: t('food.camera.light'), turn: t('food.camera.turn'), shutter: t('food.photo.take') }
    void keep(async () => shrinkFile(await photoNative(labels)))
  }

  function shoot(video: HTMLVideoElement): void {
    // before the sheet closes and the camera with it
    void keep(() => shrink(video, { width: video.videoWidth, height: video.videoHeight }))
    setShooting(false)
  }

  return {
    isShooting,
    take,
    shoot,
    choose: (file) => void keep(() => shrinkFile(file)),
    close: () => setShooting(false),
  }
}
