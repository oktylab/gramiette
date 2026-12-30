'use client'
import { type ReactElement, useState } from 'react'
import { FoodPic } from '@/components/food'
import { Icon } from '@/components/ui'
import { usePickFile } from '@/components/ui/field/usePickFile'
import type { FoodIcon } from '@/domain/foodIcons'
import { PhotoSheet } from '@/features/food/photo/PhotoSheet'
import { usePhoto } from '@/features/food/photo/usePhoto'
import { useApp } from '@/page/app/useApp'
import { PictureSheet } from './PictureSheet'

interface PictureTileProps {
  /** the one that was chosen */
  icon: FoodIcon | null
  /** the one it has without choosing */
  usual: FoodIcon
  /** null is the usual one again */
  onIcon: (icon: FoodIcon | null) => void
  /** the address of a photo, where there can be one */
  photo?: string | null
  onPhoto?: (address: string) => void
}

// The picture beside the name of a food, a recipe or a meal. A tap opens all there are.
export function PictureTile({ icon, usual, onIcon, photo = null, onPhoto }: PictureTileProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setOpen] = useState(false)
  const { isShooting, take, shoot, choose, close } = usePhoto((address) => onPhoto?.(address))
  const [pick, input] = usePickFile('image/*', choose)
  const now = icon ?? usual
  const first = (act: () => void) => () => {
    setOpen(false)
    act()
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
          photo={onPhoto && { take: first(take), pick: first(pick) }}
          onChoose={(chosen) => first(() => onIcon(chosen === usual ? null : chosen))()}
          onClose={() => setOpen(false)}
        />
      )}
      {onPhoto && input}
      {onPhoto && <PhotoSheet open={isShooting} onClose={close} onShot={shoot} />}
    </>
  )
}
