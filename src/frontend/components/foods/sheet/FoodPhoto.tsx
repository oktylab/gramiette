import Image from 'next/image'
import { type ReactElement, useId, useState } from 'react'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { FoodPic } from '@/frontend/components/foods/picture/FoodPic'
import { UiSheet } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodPicture } from '@/frontend/hooks/foods/picture/useFoodPicture'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPhotoProps {
  src: string
  icon: FoodIcon
  name: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodPhoto({ src, icon, name }: FoodPhotoProps): ReactElement {
  const { t } = useApp()
  const [isLarge, setIsLarge] = useState(false)
  const pictureId = useId()
  const source = useFoodPicture(src)
  return (
    <>
      <button type="button" className="flex-none" aria-label={t('food.photo')} onClick={() => setIsLarge(true)}>
        <FoodPic key={src} src={src} icon={icon} look="big" />
      </button>
      <UiSheet labelledBy={pictureId} isOpen={isLarge} onClose={() => setIsLarge(false)}>
        {source && (
          <Image
            id={pictureId}
            unoptimized
            src={source}
            alt={name}
            width={400}
            height={400}
            className="block h-auto max-h-[62dvh] w-full rounded-card object-contain"
            referrerPolicy="no-referrer"
          />
        )}
      </UiSheet>
    </>
  )
}
