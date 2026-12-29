'use client'
import type { ReactElement } from 'react'
import { FoodPic } from '@/components/food'
import { Icon, Menu } from '@/components/ui'
import { usePickFile } from '@/components/ui/field/usePickFile'
import { useApp } from '@/page/app/useApp'
import { PhotoSheet } from './PhotoSheet'
import { usePhoto } from './usePhoto'

interface PhotoTileProps {
  /** the address of a photo */
  value: string | null
  onChange: (address: string | null) => void
}

export function PhotoTile({ value, onChange }: PhotoTileProps): ReactElement {
  const { t } = useApp()
  const { isShooting, take, shoot, choose, close } = usePhoto(onChange)
  const [pick, input] = usePickFile('image/*', choose)
  return (
    <>
      <Menu
        label={t('food.photo')}
        className="fphoto"
        items={[
          { label: t('food.photo.take'), icon: 'camera', onClick: take },
          { label: t('food.photo.choose'), icon: 'image', onClick: pick },
          !!value && { label: t('food.remove'), icon: 'trash', danger: true, onClick: () => onChange(null) },
        ]}
      >
        <span className="sr-only">{t('food.photo')}</span>
        {value ? <FoodPic key={value} src={value} icon="dish" big /> : <Icon name="camera" />}
      </Menu>
      {input}
      <PhotoSheet open={isShooting} onClose={close} onShot={shoot} />
    </>
  )
}
