'use client'
import Image from 'next/image'
import { type ReactElement, useState } from 'react'
import { FoodPic } from '@/components/food'
import { usePicture } from '@/components/food/row/usePicture'
import { Sheet } from '@/components/ui'
import type { FoodIcon } from '@/domain/foodIcons'
import { useApp } from '@/page/app/useApp'
import { LARGE_PX } from './FoodPhoto.const'

interface FoodPhotoProps {
  src: string
  icon: FoodIcon
  name: string
}

// Small beside the name; a tap shows it large.
export function FoodPhoto({ src, icon, name }: FoodPhotoProps): ReactElement {
  const { t } = useApp()
  const [isLarge, setLarge] = useState(false)
  const { source } = usePicture(src)
  return (
    <>
      <button type="button" className="flex-none" aria-label={t('food.photo')} onClick={() => setLarge(true)}>
        <FoodPic key={src} src={src} icon={icon} big />
      </button>
      <Sheet open={isLarge} onClose={() => setLarge(false)}>
        {source && (
          <Image
            unoptimized
            src={source}
            alt={name}
            width={LARGE_PX}
            height={LARGE_PX}
            className="fhead-l"
            referrerPolicy="no-referrer"
          />
        )}
      </Sheet>
    </>
  )
}
