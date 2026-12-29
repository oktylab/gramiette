import type { ReactElement, ReactNode } from 'react'
import { Empty } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import type { CameraError } from './Camera'

interface NoCameraProps {
  error: CameraError
  onRetry: () => void
  note: ReactNode
}

export function NoCamera({ error, onRetry, note }: NoCameraProps): ReactElement {
  const { t } = useApp()
  const retry = (
    <button type="button" className="btn primary" onClick={onRetry}>
      {t('food.retry')}
    </button>
  )
  return (
    <Empty icon="camera" title={t(`food.camera.${error}`)} action={error === 'denied' && retry}>
      {note}
    </Empty>
  )
}
