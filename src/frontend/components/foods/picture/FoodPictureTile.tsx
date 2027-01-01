import { type ReactElement, useId, useRef, useState } from 'react'
import type { FoodIcon } from '@/shared/enums/foodIcons'
import { UiIcon, UiPickFile } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import { useFoodPhoto } from '@/frontend/hooks/foods/picture/useFoodPhoto'
import { useUiEmojiLeft } from '@/frontend/hooks/ui/useUiEmojiLeft'
import { uiEmojiMoves } from '@/frontend/services/ui/UiEmojiMoves'
import { FoodPic } from './FoodPic'
import { FoodPhotoSheet } from './FoodPhotoSheet'
import { FoodPictureSheet } from './FoodPictureSheet'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPictureTileProps {
  icon: FoodIcon | null
  usual: FoodIcon
  onIcon: (icon: FoodIcon | null) => void
  photo?: string | null
  onPhoto?: (address: string) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodPictureTile({ icon, usual, onIcon, photo = null, onPhoto }: FoodPictureTileProps): ReactElement {
  const { t } = useApp()
  const [isOpen, setIsOpen] = useState(false)
  const { isShooting, take, shoot, choose, close } = useFoodPhoto((address) => onPhoto?.(address))
  const input = useRef<HTMLInputElement>(null)
  const now = icon ?? usual
  const place = `picture ${useId()}`
  useUiEmojiLeft(place)

  function closeAnd(act: () => void): void {
    setIsOpen(false)
    act()
  }

  function pick(chosen: FoodIcon): void {
    onIcon(chosen === usual ? null : chosen)
    uiEmojiMoves.begin(place)
  }

  return (
    <>
      <button
        type="button"
        className="relative grid size-56 flex-none place-items-center rounded-field bg-soft"
        aria-label={t('food.picture')}
        onClick={() => setIsOpen(true)}
      >
        <FoodPic key={photo} src={photo} icon={now} place={place} look="whole" />
        <UiIcon name="pencil" look="corner" />
      </button>
      {isOpen && (
        <FoodPictureSheet
          value={photo ? null : now}
          photo={onPhoto && { take: () => closeAnd(take), pick: () => closeAnd(() => input.current?.click()) }}
          onPick={(chosen) => closeAnd(() => pick(chosen))}
          onClose={() => setIsOpen(false)}
        />
      )}
      {onPhoto && <UiPickFile ref={input} accept="image/*" onFile={choose} />}
      {onPhoto && <FoodPhotoSheet isOpen={isShooting} onClose={close} onShot={shoot} />}
    </>
  )
}
