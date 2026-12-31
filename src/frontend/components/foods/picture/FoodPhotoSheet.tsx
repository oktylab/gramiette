import { type ReactElement, useRef } from 'react'
import { FoodCameraButton } from '@/frontend/components/foods/scanner/FoodCameraButton'
import { FoodCameraView } from '@/frontend/components/foods/scanner/FoodCameraView'
import { UiSheet } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodPhotoSheetProps {
  isOpen: boolean
  onClose: () => void
  onShot: (video: HTMLVideoElement) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodPhotoSheet({ isOpen, onClose, onShot }: FoodPhotoSheetProps): ReactElement {
  const { t } = useApp()
  const video = useRef<HTMLVideoElement>(null)
  return (
    <UiSheet isOpen={isOpen} onClose={onClose} title={t('food.photo')}>
      <FoodCameraView look="sheet" label={t('food.photo')} video={video}>
        <FoodCameraButton
          look="shutter"
          label={t('food.photo.take')}
          onClick={() => video.current && onShot(video.current)}
        />
      </FoodCameraView>
    </UiSheet>
  )
}
