import { useSyncExternalStore } from 'react'
import { type ActivityKind, isRoute } from '@/domain/activity'
import { useApp } from '@/page/app/useApp'
import { areaAround } from '@/page/map/offline/area'
import { areaNow } from '@/page/map/offline/areaState'
import { offlineMaps, percentOf } from '@/page/map/offline/OfflineMaps'
import { useOfflineMaps } from '@/page/map/offline/useOfflineMaps'
import { type Whereabout, whereabouts } from '@/page/recording/Whereabouts'
import { chosenArea } from './chosenArea'

interface MapFirst {
  label: string
  open: () => void
}

// A route starts where its map is on the phone. Until then the button brings the map. Null when it can start, and as long as
// nobody knows where it would be.
export function useMapFirst(kind: ActivityKind): MapFirst | null {
  const { t } = useApp()
  const offline = useOfflineMaps()
  const { place } = useSyncExternalStore<Whereabout>(whereabouts.subscribe, whereabouts.now, whereabouts.atStart)
  if (!isRoute(kind) || !place || offlineMaps.has(place)) return null
  const area = offlineMaps.begunAt(place) ?? areaAround(place)
  const { state, progress } = areaNow(offline, area)
  const isGoing = state === 'going' && progress
  return {
    label: isGoing ? t('act.area.percent', { n: percentOf(progress) }) : t('act.area.get'),
    open: () => chosenArea.choose(area),
  }
}
