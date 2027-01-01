import type { ReactElement } from 'react'
import { UiIconButton } from '@/frontend/components/ui'
import type { ActivitySensorsShown } from '@/frontend/features/activity/schemas/activitySensors'
import { useApp } from '@/frontend/hooks/app/useApp'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivitySensorsButtonProps {
  sensors: ActivitySensorsShown
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivitySensorsButton({ sensors }: ActivitySensorsButtonProps): ReactElement {
  const { t } = useApp()
  const { isOpen, turn } = sensors
  return (
    <UiIconButton
      as={<button type="button" className="aria-pressed:bg-label aria-pressed:text-layer" />}
      icon="pulse"
      look="round"
      label={t('activity.sensors')}
      isPressed={isOpen}
      onClick={turn}
    />
  )
}
