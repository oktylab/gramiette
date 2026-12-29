import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'

export function TurnButton({ onClick }: { onClick: () => void }): ReactElement {
  const { t } = useApp()
  return (
    <button type="button" className="scan-b turn" aria-label={t('food.camera.turn')} onClick={onClick}>
      <Icon name="cameraRotate" />
    </button>
  )
}
