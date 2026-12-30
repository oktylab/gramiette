import type { Correction } from '@/domain/activity'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import { type Choice, saidOn, type Side } from './saidOn'
import { isAdded } from './addedOn'
import type { Tile } from './tilesOf'

// Places that are left of a tile at least.
const LEFT = 6

const besideOf = (tiles: Tile[], tile: Tile, side: Side): Tile | undefined =>
  tiles[tiles.indexOf(tile) + (side === 'to' ? 1 : -1)]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// From where to where an end of a tile can be pulled: over all of its neighbour, and in until hardly anything is left. Null
// where it cannot move: nobody can say that more of a way was not known, or that a pause was longer than its clock, and what
// was added ends at a time, and at a place on the map.
export function reachOf(
  tiles: Tile[],
  tile: Tile,
  { side, own }: { side: Side; own: Stretch },
): [number, number] | null {
  const beside = besideOf(tiles, tile, side)
  if (!beside && isAdded(tile, side, own)) return null
  const isGrowing = !!beside && isChoice(tile) && tile.name !== 'pause' && tile.name !== 'jump'
  const isShrinking = tile.to - tile.from > LEFT && (beside ? beside.is !== 'guess' : tile.is !== 'out')
  const at = tile[side]
  const out = isGrowing ? beside[side] : at
  const [least, most] =
    side === 'to' ? [isShrinking ? tile.from + LEFT : at, out] : [out, isShrinking ? tile.to - LEFT : at]
  return least < most ? [least, most] : null
}

const isChoice = (tile: Tile): tile is Tile & { is: Choice } => tile.is !== 'guess'

export interface Pull {
  tile: Tile
  side: Side
  /** the number of the place it is let go over */
  id: number
}

export interface Pulled {
  /** what the tile is after it */
  stretch: Stretch
  /** null where both sides are the same, and only the border between them moves */
  said: Correction | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// An end of a tile let go at another place: what it was pulled over is now what the tile is, and what it left is what lies
// beside it. Beyond the first and the last tile nothing belongs to the way.
export function pullEnd(tiles: Tile[], { tile, side, id }: Pull, all: Stretch): Pulled {
  const at = tile[side]
  const beside = besideOf(tiles, tile, side)
  const isGrowing = side === 'to' ? id > at : id < at
  const stretch = { from: tile.from, to: tile.to, [side]: id }
  const [winner, loser] = isGrowing ? [tile, beside] : [beside, tile]
  const is = winner ? winner.is : 'out'
  if (id === at || is === loser?.is || is === 'guess') return { stretch, said: null }
  const over = { from: Math.min(at, id), to: Math.max(at, id) }
  // a stop is one place and a gap has two ends, so both are said anew as a whole
  const isWhole = winner && is !== 'go'
  const whole = isWhole ? { from: Math.min(winner.from, over.from), to: Math.max(winner.to, over.to) } : over
  return { stretch, said: saidOn(whole, is, all) }
}
