import { useSyncExternalStore } from 'react'
import { useApp } from '@/page/app/useApp'
import { areaAround } from '@/page/atlas/offline/area'
import { areaNow } from '@/page/atlas/offline/areaNow'
import { percentOf } from '@/page/atlas/offline/percentOf'
import { chosenArea } from '@/page/atlas/offline/pickedAreas'
import { offlineMaps } from '@/page/atlas/offline/OfflineMaps'
import { useOfflineMaps } from '@/page/atlas/offline/useOfflineMaps'
import { type Whereabout, whereabouts } from '@/page/recording/Whereabouts'

interface MapFirst {
  label: string
  open: () => void
}

export function useMapFirst(): MapFirst | null {
  const { t } = useApp()
  const offline = useOfflineMaps()
  const { place } = useSyncExternalStore<Whereabout>(whereabouts.subscribe, whereabouts.now, whereabouts.atStart)
  if (!place || offlineMaps.has(place)) return null
  const area = offlineMaps.begunAt(place) ?? areaAround(place)
  const { state, progress } = areaNow(offline, area)
  const isGoing = state === 'going' && progress
  return {
    label: isGoing ? t('act.area.percent', { n: percentOf(progress) }) : t('act.area.get'),
    open: () => chosenArea.tell(area),
  }
}
