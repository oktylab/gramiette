import type { ReactElement, ReactNode } from 'react'
import { UiEmpty, UiButton } from '@/frontend/components/ui'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { PictureCameraError } from '@/frontend/services/pictures/PictureCamera'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface FoodNoCameraProps {
  error: PictureCameraError
  onRetry: () => void
  note: ReactNode
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function FoodNoCamera({ error, onRetry, note }: FoodNoCameraProps): ReactElement {
  const { t } = useApp()
  const retry = (
    <UiButton look="primary" size="fit" onClick={onRetry}>
      {t('common.retry')}
    </UiButton>
  )
  return (
    <UiEmpty icon="camera" title={t(`food.camera.${error}`)} action={error === 'denied' && retry}>
      {note}
    </UiEmpty>
  )
}
