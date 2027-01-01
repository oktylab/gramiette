import type { Correction, Fixes } from '@/shared/schemas/activity/activityTrack'
import type {
  ActivityChange,
  ActivityTile,
  ActivityTileChanges,
} from '@/frontend/features/activity/schemas/activityEditing'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import type { ActivitySide } from '@/frontend/features/activity/config/activityEdit'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { activityWhole } from '@/frontend/utils/activity/activityWhole'
import { addedOn, isOnlyAdded, pullEnd, saidOn, tookOn } from './activitySaid'
import { placeAt } from './activityShape'
import { tileChoiceOf, ownTimeOf } from './activityTiles'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Asked {
  tiles: ActivityTile[]
  tile: ActivityTile | null
  change: (change: ActivityChange) => void
  see: (places: LinePlace[]) => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function isLeft(fixes: Fixes, corrections: Correction[]): boolean {
  return !!activityWhole(fixes, corrections).shown?.parts.some(({ is }) => is !== 'break')
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tileChanges(way: ActivitySavedWay | null, { tiles, tile, change, see }: Asked): ActivityTileChanges {
  const all = { from: tiles[0]?.from ?? 0, to: tiles.at(-1)?.to ?? 0 }
  const own = way ? ownTimeOf(way.fixes) : all

  function adding(side: ActivitySide): (() => void) | null {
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
      if (!tile || tileChoiceOf(tile) === is) return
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
