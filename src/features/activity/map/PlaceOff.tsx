import type { ReactElement } from 'react'
import { Icon } from '@/components/ui'
import { useApp } from '@/page/app/useApp'
import { whereabouts } from '@/page/recording/Whereabouts'

// Over the map while the phone does not say where it is. One tap asks for all of it: the permission, then the switch.
export function PlaceOff(): ReactElement {
  const { t } = useApp()
  return (
    <div className="act-off">
      <button type="button" className="btn primary" onClick={() => void whereabouts.wake()}>
        <Icon name="gps" />
        {t('act.place.turnOn')}
      </button>
    </div>
  )
}
