import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { photoAddress } from '@/shared/utils/photoAddress'
import { useApp } from '@/frontend/hooks/app/useApp'
import { noticeToasts } from '@/frontend/services/notices/NoticeToasts'
import { hasPlugin } from '@/frontend/services/phone/phoneBridge'
import { photoNative, scanCancelled } from '@/frontend/services/phone/phoneScanner'
import { shrink, shrinkFile } from '@/frontend/services/pictures/pictureShrink'
import { foodPhotoProblem } from '@/frontend/utils/foods/foodPhotoProblem'
import { foodMutations } from '@/frontend/queries/foodMutations'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPhotoActs {
  isShooting: boolean
  take: () => void
  shoot: (video: HTMLVideoElement) => void
  choose: (file: Blob) => void
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useFoodPhoto(onChange: (address: string) => void): FoodPhotoActs {
  const { t } = useApp()
  const [isShooting, setIsShooting] = useState(false)
  const { mutate: keep } = useMutation({
    ...foodMutations.addPhoto(),
    onSuccess: ({ item: id }) => onChange(photoAddress(id)),
    onError: (error) => {
      if (!scanCancelled(error)) noticeToasts.show(t(foodPhotoProblem(error)), { bad: true })
    },
  })

  function take(): void {
    if (!hasPlugin('BarcodeScanner')) return setIsShooting(true)
    const labels = { light: t('food.camera.light'), turn: t('food.camera.turn'), shutter: t('food.photo.take') }
    keep(async () => shrinkFile(await photoNative(labels)))
  }

  function shoot(video: HTMLVideoElement): void {
    keep(() => shrink(video, { width: video.videoWidth, height: video.videoHeight }))
    setIsShooting(false)
  }

  return {
    isShooting,
    take,
    shoot,
    choose: (file) => keep(() => shrinkFile(file)),
    close: () => setIsShooting(false),
  }
}
