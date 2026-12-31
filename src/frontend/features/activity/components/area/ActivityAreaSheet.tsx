import Skeleton from 'react-loading-skeleton'
import { type ReactElement, useEffect } from 'react'
import { UiLater, UiSheet, UiWaitRows, UiWaiting } from '@/frontend/components/ui'
import { activitySayHeight } from '@/frontend/features/activity/services/activitySayHeight'
import type { MapArea } from '@/frontend/utils/map/mapArea'
import { areaNow } from '@/frontend/utils/map/mapAreaNow'
import { usePhoneOfflineMaps } from '@/frontend/hooks/phone/usePhoneOfflineMaps'
import { ActivityAreaCard } from './ActivityAreaCard'
import { ActivityAreaTitle } from './ActivityAreaTitle'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityAreaSheetProps {
  area: MapArea
  onClose: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityAreaSheet({ area, onClose }: ActivityAreaSheetProps): ReactElement {
  const offline = usePhoneOfflineMaps()
  const now = areaNow(offline, area)
  const name = offline.maps.find(({ id }) => id === area.id)?.name
  const isHere = now.state === 'here'

  useEffect(() => {
    if (isHere) onClose()
  }, [isHere, onClose])

  const title = (
    <UiLater key={area.id} fallback={<Skeleton width="8em" />}>
      <ActivityAreaTitle area={area} />
    </UiLater>
  )
  return (
    <UiSheet isOpen onClose={onClose} title={name || title} isBeside>
      <div ref={activitySayHeight} data-tunes="">
        <UiWaiting key={area.id} fallback={<UiWaitRows count={3} />}>
          <ActivityAreaCard area={area} now={now} />
        </UiWaiting>
      </div>
    </UiSheet>
  )
}
