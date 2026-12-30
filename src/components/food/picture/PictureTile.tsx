'use client'
import { type ReactElement, useRef, useState } from 'react'
import { Icon, PickFile } from '@/components/ui'
import { photos } from '@/contracts/photos'
import type { FoodIcon } from '@/domain/foodIcons'
import { photoAddress } from '@/domain/photos'
import { ask } from '@/page/api/request'
import { toast } from '@/page/app/toasts'
import { useApp } from '@/page/app/useApp'
import { shrink, shrinkFile } from '@/page/files/shrink'
import { hasPlugin } from '@/page/native/bridge'
import { photoNative, scanCancelled } from '@/page/native/sensors'
import { FoodPic } from './FoodPic'
import { photoProblem } from './photoProblem'
import { PhotoSheet } from './PhotoSheet'
import { PictureSheet } from './PictureSheet'

interface PictureTileProps {
  icon: FoodIcon | null
  usual: FoodIcon
  onIcon: (icon: FoodIcon | null) => void
  photo?: string | null
  onPhoto?: (address: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function PictureTile({ icon, usual, onIcon, photo = null, onPhoto }: PictureTileProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const { isShooting, take, shoot, choose, close } = usePhoto((address) => onPhoto?.(address))
  const input = useRef<HTMLInputElement>(null)
  const now = icon ?? usual
  const first = (act: () => void) => () => {
    setOpen(false)
    act()
  }
  function pick(): void {
    setOpen(false)
    input.current?.click()
  }
  return (
    <>
      <button type="button" className="fphoto" aria-label={t('food.picture')} onClick={() => setOpen(true)}>
        <FoodPic key={photo} src={photo} icon={now} big />
        <Icon name="pencil" className="fphoto-c" />
      </button>
      {isOpen && (
        <PictureSheet
          value={photo ? null : now}
          photo={onPhoto && { take: first(take), pick }}
          onChoose={(chosen) => first(() => onIcon(chosen === usual ? null : chosen))()}
          onClose={() => setOpen(false)}
        />
      )}
      {onPhoto && <PickFile ref={input} accept="image/*" onFile={choose} />}
      {onPhoto && <PhotoSheet open={isShooting} onClose={close} onShot={shoot} />}
    </>
  )
}

interface PhotoActs {
  isShooting: boolean
  take: () => void
  shoot: (video: HTMLVideoElement) => void
  choose: (file: Blob) => void
  close: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function usePhoto(onChange: (address: string) => void): PhotoActs {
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
