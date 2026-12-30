import { ADDED } from '@/config/activity'
import type { Fixes } from '@/domain/activity'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { Side } from './saidOn'
import type { Tile } from './tilesOf'

// Where what was added meets what the phone said itself.
export const ownOf = ({ t, room = 0 }: Pick<Fixes, 't' | 'room'>): Stretch => ({ from: room - 1, to: t.length - room })

// Whether a tile begins or ends with a part that the phone never recorded.
export const isAdded = (tile: Tile, side: Side, own: Stretch): boolean =>
  side === 'from' ? tile.from < own.from : tile.to > own.to

// What a part would go over that comes before the first tile, or after the last; null where none can come: one is enough, and
// there is nothing to go on from where the way was cut off. It leads nowhere yet, and its far end is pulled on the map.
export function addedOn(tiles: Tile[], side: Side, own: Stretch): Stretch | null {
  const tile = side === 'from' ? tiles[0] : tiles.at(-1)
  if (!tile || tile.is === 'out' || isAdded(tile, side, own)) return null
  return side === 'from' ? { from: 0, to: own.from } : { from: own.to, to: own.to + ADDED.places - 1 }
}

// Nothing is left of a part that was added once it is removed: there is nothing under it.
export const isOnlyAdded = ({ from, to }: Stretch, own: Stretch): boolean => to <= own.from || from >= own.to
