import { useMemo, useState } from 'react'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { WayTouch } from '@/features/activity/map/mapView'
import type { Bendable } from '@/features/activity/map/way/points/Handles'
import type { Corrections } from '@/features/activity/parts/useCorrections'
import type { SavedWay } from '@/features/activity/parts/useParts'
import type { Place } from '@/rules/activity/distance'
import { lineOf, placeAt } from './line/lineOf'
import type { Pull } from './tiles/pullEnd'
import { ownOf } from './tiles/addedOn'
import { type TileChanges, tileChanges } from './tileChanges'
import { bordersOf, firstOf, type Tile, tileAt, tilesOf } from './tiles/tilesOf'
import { useDots } from './line/useDots'
import { useSteps } from './useSteps'
import { NOTHING } from './useSteps.const'

export interface Editing extends TileChanges {
  isOpen: boolean
  tiles: Tile[]
  tile: Tile | null
  /** what is in full ink on the map */
  marked: Stretch | null
  /** where the end that is held would be */
  edge: Place | null
  /** where the map goes */
  focus: Place[] | null
  bendable: Bendable | null
  touch: WayTouch
  open: () => void
  close: () => void
  choose: (tile: Tile) => void
  /** an end of the tile is held over a place */
  hold: (pull: Pull | null) => void
  /** null while there is nothing to take back */
  undo: (() => void) | null
}

// The way as a row of tiles, one of them chosen: said to be something else, made longer or shorter, or shaped by its dots on the
// map. Each is there at once, and can be taken back.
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
    // somebody who stood is one dot, which is seen from far too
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
