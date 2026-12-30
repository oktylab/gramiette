import type { SavedWay } from '@/features/activity/parts/useParts'
import type { Place } from '@/rules/activity/distance'
import { placeAt } from './line/lineOf'
import { addedOn, isOnlyAdded, ownOf } from './tiles/addedOn'
import { choiceOf } from './tiles/choiceOf'
import { type Pull, pullEnd } from './tiles/pullEnd'
import { type Choice, saidOn, type Side, tookOn } from './tiles/saidOn'
import type { Tile } from './tiles/tilesOf'
import type { Change } from './useSteps'

export interface TileChanges {
  say: (is: Choice) => void
  /** an end of the tile is let go over a place */
  pull: (pull: Pull) => void
  /** how many seconds the tile took, once one of its ends was at another time */
  time: (seconds: number, side: Side) => void
  /** a part before the first tile or after the last; null where none can be added */
  add: Record<Side, (() => void) | null>
}

interface Asked {
  tiles: Tile[]
  tile: Tile | null
  change: (change: Change) => void
  /** the map goes there */
  see: (places: Place[]) => void
}

// What can be done to the tiles, each as what the person said of the way by it.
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
