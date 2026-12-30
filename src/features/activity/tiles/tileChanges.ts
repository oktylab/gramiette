import type { Correction, Fixes } from '@/domain/activity'
import type { Change } from '@/features/activity/edit/useSteps'
import type { SavedWay } from '@/features/activity/way/useSavedWay'
import type { Bendable, Stretch, WayTouch } from '@/map/mapView'
import type { Place } from '@/rules/activity/line/line'
import { partsOf } from '@/rules/activity/parts/partsOf'
import { wayOf } from '@/rules/activity/way/wayOf'
import { addedOn, isOnlyAdded, type Pull, pullEnd, saidOn, tookOn } from './said'
import { placeAt } from './shape'
import { type Choice, choiceOf, ownOf, type Side, type Tile } from './tiles'

export interface Editing extends TileChanges {
  isOpen: boolean
  tiles: Tile[]
  tile: Tile | null
  marked: Stretch | null
  edge: Place | null
  focus: Place[] | null
  bendable: Bendable | null
  touch: WayTouch
  open: () => void
  close: () => void
  choose: (tile: Tile) => void
  hold: (pull: Pull | null) => void
  undo: (() => void) | null
}

interface TileChanges {
  say: (is: Choice) => void
  pull: (pull: Pull) => void
  time: (seconds: number, side: Side) => void
  add: Record<Side, (() => void) | null>
}

interface Asked {
  tiles: Tile[]
  tile: Tile | null
  change: (change: Change) => void
  see: (places: Place[]) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isLeft(fixes: Fixes, corrections: Correction[]): boolean {
  const way = wayOf(fixes, corrections)
  return !!way.track && partsOf(fixes, way, corrections).some(({ is }) => is !== 'break')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tileChanges(way: SavedWay | null, { tiles, tile, change, see }: Asked): TileChanges {
  const all = { from: tiles[0]?.from ?? 0, to: tiles.at(-1)?.to ?? 0 }
  const own = way ? ownOf(way.fixes) : all

  function adding(side: Side): (() => void) | null {
    const ends = addedOn(tiles, side, own)
    if (!ends) return null
    const place = way && placeAt(way, all[side])
    const before = side === 'from' ? { from: ends.to, to: all.from } : { from: all.to, to: ends.from }
    return () => {
      change({ said: { ...ends, is: 'gone', sure: true }, before, ends })
      if (place) see([place])
    }
  }

  return {
    say: (is) => {
      if (!tile || choiceOf(tile) === is) return
      const { from, to } = tile
      const isGone = is === 'out' && isOnlyAdded(tile, own)
      const said = isGone ? { from, to, is: 'break' as const, sure: true as const } : saidOn(tile, is, all)
      change({ said, before: tile, ends: tile })
    },
    pull: (pull) => {
      const { stretch, said } = pullEnd(tiles, pull, all)
      if (pull.id !== pull.tile[pull.side]) change({ said, before: pull.tile, ends: stretch })
    },
    time: (seconds, side) => tile && change({ said: tookOn(tile, seconds, side), before: tile, ends: tile }),
    add: { from: adding('from'), to: adding('to') },
  }
}
