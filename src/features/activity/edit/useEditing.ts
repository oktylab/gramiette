import { useMemo, useState } from 'react'
import type { Correction } from '@/domain/activity'
import type { Pull } from '@/features/activity/tiles/said'
import { bendableOf, lineOf, placeAt, putDots, shapedBy } from '@/features/activity/tiles/shape'
import { type Editing, tileChanges } from '@/features/activity/tiles/tileChanges'
import { bordersOf, firstOf, ownOf, type Tile, tileAt, tilesOf } from '@/features/activity/tiles/tiles'
import type { Corrections, SavedWay } from '@/features/activity/way/useSavedWay'
import type { Bendable, WayTouch } from '@/map/mapView'
import type { Place } from '@/rules/activity/line/line'
import { NOTHING } from './look'
import { useSteps } from './useSteps'

interface Chosen {
  tiles: Tile[]
  tile: Tile | null
  corrections: Correction[]
  made: number[]
}

interface Dots {
  bendable: Bendable | null
  shape: (...shaped: Parameters<WayTouch['shaped']>) => ReturnType<typeof shapedBy>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function useDots(way: SavedWay | null, { tiles, tile, corrections, made }: Chosen): Dots {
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function useEditing(way: SavedWay | null, corrections: Corrections): Editing {
  const [isOpen, setOpen] = useState(false)
  const [held, setHeld] = useState<Pull | null>(null)
  const [focus, setFocus] = useState<Place[] | null>(null)
  const { borders, chosen, made, begin, mark, change, takeBack } = useSteps(way, corrections)
  const tiles = useMemo(() => (way ? tilesOf(way.parts, borders, way.moments) : []), [way, borders])
  const tile = chosen && tileAt(tiles, chosen)
  const { bendable, shape } = useDots(way, { tiles, tile, corrections: corrections.all, made })

  function choose(next: Tile): void {
    mark({ from: next.from, to: next.to })
    const places = way ? lineOf(way, next).map(({ place }) => place) : []
    setFocus(next.is === 'stop' ? places.slice(0, 1) : places)
  }
  function open(): void {
    if (!way) return
    const cuts = bordersOf(way.parts, ownOf(way.fixes))
    begin({ ...NOTHING, borders: cuts, chosen: firstOf(tilesOf(way.parts, cuts, way.moments)) })
    setFocus(way.parts.flatMap(({ places }) => places))
    setOpen(true)
  }
  function close(): void {
    setOpen(false)
    setFocus(null)
    begin(NOTHING)
  }

  return {
    isOpen,
    tiles,
    tile,
    marked: held ? { from: held.tile.from, to: held.tile.to, [held.side]: held.id } : tile,
    edge: held && way && placeAt(way, held.id),
    focus,
    bendable: held ? null : bendable,
    touch: {
      tapped: (id) => {
        const next = tileAt(tiles, { from: id, to: id + 1 })
        if (next && next !== tile) choose(next)
      },
      shaped: (shaped) => tile && change({ ...shape(shaped), before: tile, ends: tile }),
    },
    open,
    close,
    choose,
    hold: setHeld,
    ...tileChanges(way, { tiles, tile, change, see: setFocus }),
    undo: takeBack,
  }
}
