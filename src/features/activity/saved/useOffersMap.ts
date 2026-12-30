import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { AREA } from '@/config/offlineMap'
import type { Track } from '@/domain/activity'
import { placesOf } from '@/features/activity/map/way/lines/wayLines'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { squareAt } from '@/page/map/square'

// Whether a way that was gone leads over a place whose map is not on the phone, or is still on its way there: one that came
// from another app, or from another phone.
export function useOffersMap(track: Track | null): boolean {
  // one place of each square is enough, however long the way is
  const places = useMemo(() => {
    const squares = (track ? placesOf(track) : []).map((place) => {
      const { x, y } = squareAt(place, AREA.zoom)
      return [`${x}/${y}`, place] as const
    })
    return [...new Map(squares).values()]
  }, [track])
  const isMissing = useCallback(
    () => places.some((place) => !offlineMaps.has(place) || !!offlineMaps.begunAt(place)),
    [places],
  )
  return useSyncExternalStore(offlineMaps.subscribe, isMissing, () => false)
}
