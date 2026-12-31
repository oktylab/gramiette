import { useMemo } from 'react'
import type { ActivityTile } from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { bendableOf, placeAt, putDots, shapedBy } from '@/frontend/features/activity/utils/edit/activityShape'
import type { MapBendable, MapShaped } from '@/frontend/schemas/map/mapView'
import type { Correction } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityChosen {
  tiles: ActivityTile[]
  tile: ActivityTile | null
  corrections: Correction[]
  made: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface ActivityDots {
  bendable: MapBendable | null
  shape: (shaped: MapShaped) => ReturnType<typeof shapedBy>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useActivityDots(way: ActivitySavedWay | null, chosen: ActivityChosen): ActivityDots {
  const { tiles, tile, corrections, made } = chosen
  const put = useMemo(() => (way ? putDots(way.fixes, corrections) : []), [way, corrections])
  const bendable = useMemo(
    () => way && tile && bendableOf(way, tiles, tile, [...put, ...made]),
    [way, tiles, tile, put, made],
  )
  return {
    bendable,
    shape: (shaped) => {
      const { did, dot } = shaped
      const to = did === 'added' && tile?.is === 'guess' && way ? placeAt(way, dot.id) : null
      return shapedBy(to ? { did: 'moved', dot, to } : shaped, { made, put })
    },
  }
}
