import { ADDED } from '@/config/activity'
import type { Correction } from '@/domain/activity'
import type { Stretch } from '@/map/mapView'
import type { Place } from '@/rules/activity/line/line'
import type { Choice, Side, Tile } from './tiles'

const LEFT = 6

export interface Pull {
  tile: Tile
  side: Side
  id: number
}

interface Pulled {
  stretch: Stretch
  said: Correction | null
}

interface Bend {
  id: number
  before: number | null
  after: number | null
}

const isAdded = (tile: Tile, side: Side, own: Stretch): boolean =>
  side === 'from' ? tile.from < own.from : tile.to > own.to

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function addedOn(tiles: Tile[], side: Side, own: Stretch): Stretch | null {
  const tile = side === 'from' ? tiles[0] : tiles.at(-1)
  if (!tile || tile.is === 'out' || isAdded(tile, side, own)) return null
  return side === 'from' ? { from: 0, to: own.from } : { from: own.to, to: own.to + ADDED.places - 1 }
}

export const isOnlyAdded = ({ from, to }: Stretch, own: Stretch): boolean => to <= own.from || from >= own.to

const besideOf = (tiles: Tile[], tile: Tile, side: Side): Tile | undefined =>
  tiles[tiles.indexOf(tile) + (side === 'to' ? 1 : -1)]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pullEnd(tiles: Tile[], { tile, side, id }: Pull, all: Stretch): Pulled {
  const at = tile[side]
  const beside = besideOf(tiles, tile, side)
  const isGrowing = side === 'to' ? id > at : id < at
  const stretch = { from: tile.from, to: tile.to, [side]: id }
  const [winner, loser] = isGrowing ? [tile, beside] : [beside, tile]
  const is = winner ? winner.is : 'out'
  if (id === at || is === loser?.is || is === 'guess') return { stretch, said: null }
  const over = { from: Math.min(at, id), to: Math.max(at, id) }
  const isWhole = winner && is !== 'go'
  const whole = isWhole ? { from: Math.min(winner.from, over.from), to: Math.max(winner.to, over.to) } : over
  return { stretch, said: saidOn(whole, is, all) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function saidOn({ from, to }: Stretch, is: Choice, all: Stretch): Correction {
  if (is !== 'out') return { from, to, is: is === 'go' ? 'gone' : 'stop', sure: true }
  if (to - from < 2) return { from, to, is: 'break', sure: true }
  return { from: from === all.from ? from : from + 1, to: to === all.to ? to : to - 1, is: 'break', sure: true }
}

export const tookOn = ({ from, to, is }: Tile, seconds: number, side: Side): Correction => ({
  from,
  to,
  is: 'took',
  seconds,
  moves: side === 'from' ? 'before' : 'after',
  ...(is === 'go' && { sure: true }),
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bentTo({ id, before, after }: Bend, { lat, lon }: Place): Correction {
  return {
    from: before === null ? id : before + 1,
    to: after === null ? id : after - 1,
    is: 'straight',
    put: { at: id, lat, lon },
    sure: true,
  }
}

export const straightOver = ({ before, after }: Record<'before' | 'after', number>): Correction => ({
  from: before + 1,
  to: after - 1,
  is: 'straight',
  sure: true,
})
