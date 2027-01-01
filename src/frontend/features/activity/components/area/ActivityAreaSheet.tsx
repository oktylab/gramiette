import Skeleton from 'react-loading-skeleton'
import { type ReactElement, useEffect } from 'react'
import { UiLater, UiSheet } from '@/frontend/components/ui'
import type { MapArea } from '@/frontend/utils/map/mapArea'
import { areaNow } from '@/frontend/utils/map/mapAreaNow'
import { usePhoneOfflineMaps } from '@/frontend/hooks/phone/usePhoneOfflineMaps'
import { ActivityAreaCards } from './ActivityAreaCards'
import { ActivityAreaFoot } from './ActivityAreaFoot'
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
      <ActivityAreaCards key={area.id} area={area} now={now} />
      <ActivityAreaFoot area={area} state={now.state} />
    </UiSheet>
  )
}
