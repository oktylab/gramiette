import { useSyncExternalStore } from 'react'
import { useApp } from '@/frontend/hooks/app/useApp'
import { areaAround } from '@/frontend/utils/map/mapArea'
import { areaNow, percentOf } from '@/frontend/utils/map/mapAreaNow'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { usePhoneOfflineMaps } from '@/frontend/hooks/phone/usePhoneOfflineMaps'
import { type RecorderWhereabout, recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface MapFirst {
  label: string
  open: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityMapOffer(): MapFirst | null {
  const { t } = useApp()
  const offline = usePhoneOfflineMaps()
  const { place } = useSyncExternalStore<RecorderWhereabout>(
    recorderWhereabouts.subscribe,
    recorderWhereabouts.now,
    recorderWhereabouts.atStart,
  )
  if (!place || mapOffline.has(place)) return null
  const area = mapOffline.begunAt(place) ?? areaAround(place)
  const { state, progress } = areaNow(offline, area)
  const isGoing = state === 'going' && progress
  return {
    label: isGoing ? t('activity.area.percent', { n: percentOf(progress) }) : t('activity.area.get'),
    open: () => mapPicked.chosen.tell(area),
  }
}
