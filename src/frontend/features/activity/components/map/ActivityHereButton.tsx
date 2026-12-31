import { type ReactElement, useSyncExternalStore } from 'react'
import { UiIcon, UiIconButton } from '@/frontend/components/ui'
import { ACTIVITY_MAP_BUTTONS } from '@/frontend/features/activity/config/activityMap'
import { isFinding } from '@/frontend/features/activity/services/activityPlaceState'
import { useApp } from '@/frontend/hooks/app/useApp'
import type { MapHandState, MapView } from '@/frontend/schemas/map/mapView'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityHereButtonProps {
  view: Pick<MapView, 'isLive' | 'again' | 'isEdited'>
  hand: MapHandState
  onClick: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function ActivityHereButton({
  view: { isLive, again, isEdited },
  hand,
  onClick,
}: ActivityHereButtonProps): ReactElement | null {
  const { t } = useApp()
  const isSearching = useSyncExternalStore(recorderWhereabouts.subscribe, isFinding, () => false)
  const isNow = isLive && !again
  if (isEdited && hand === 'off') return null

  const isThere = hand === 'off' || hand === 'ahead'
  const { icon, says } = isLive
    ? ACTIVITY_MAP_BUTTONS.here[hand]
    : ({ icon: 'gps', says: 'activity.map.whole' } as const)
  return (
    <UiIconButton
      look="float"
      label={t(says)}
      onClick={() => {
        onClick()
        if (isNow) void recorderWhereabouts.wake()
      }}
    >
      <UiIcon name={icon} isFilled={isThere} look={isNow && isSearching ? 'seeks' : 'plain'} />
    </UiIconButton>
  )
}
