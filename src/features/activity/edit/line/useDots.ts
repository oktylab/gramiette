import { useMemo } from 'react'
import type { Correction } from '@/domain/activity'
import type { WayTouch } from '@/features/activity/map/mapView'
import type { Bendable } from '@/features/activity/map/way/points/Handles'
import type { SavedWay } from '@/features/activity/parts/useParts'
import { bendableOf, placeAt } from './lineOf'
import { putDots } from './putDots'
import { shapedBy } from './shapedBy'
import type { Tile } from '@/features/activity/edit/tiles/tilesOf'

interface Chosen {
  tiles: Tile[]
  tile: Tile | null
  corrections: Correction[]
  /** the dots that were made and not moved yet */
  made: number[]
}

interface Dots {
  bendable: Bendable | null
  /** what a finger did to the dots, as what the person said of the way by it */
  shape: (...shaped: Parameters<WayTouch['shaped']>) => ReturnType<typeof shapedBy>
}

// The line of the chosen part, with the dots it can be shaped by.
export function useDots(way: SavedWay | null, { tiles, tile, corrections, made }: Chosen): Dots {
  const put = useMemo(() => (way ? putDots(way.fixes, corrections) : []), [way, corrections])
  const bendable = useMemo(
    () => way && tile && bendableOf(way, tiles, tile, [...put, ...made]),
    [way, tiles, tile, put, made],
  )
  return {
    bendable,
    shape: (shaped) => {
      const { did, dot } = shaped
      // the phone's guess is no line that a dot could be on, so one that is made there is one the line goes to
      const to = did === 'added' && tile?.is === 'guess' && way ? placeAt(way, dot.id) : null
      return shapedBy(to ? { did: 'moved', dot, to } : shaped, { made, put })
    },
  }
}
