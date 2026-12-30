import type { Correction } from '@/domain/activity'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { Place } from '@/rules/activity/distance'
import type { Tile, TileIs } from './tilesOf'

export type Side = 'from' | 'to'

// What somebody can say a stretch was.
export type Choice = Exclude<TileIs, 'guess'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// `all`: from where to where the way goes. What is no part of it lies between two places that are, unless it is its beginning
// or its end.
export function saidOn({ from, to }: Stretch, is: Choice, all: Stretch): Correction {
  if (is !== 'out') return { from, to, is: is === 'go' ? 'gone' : 'stop', sure: true }
  if (to - from < 2) return { from, to, is: 'break', sure: true }
  return { from: from === all.from ? from : from + 1, to: to === all.to ? to : to - 1, is: 'break', sure: true }
}

// How long it took, once one of its ends was at another time: what lies beyond that end moves with it.
export const tookOn = ({ from, to, is }: Tile, seconds: number, side: Side): Correction => ({
  from,
  to,
  is: 'took',
  seconds,
  moves: side === 'from' ? 'before' : 'after',
  ...(is === 'go' && { sure: true }),
})

export interface Bend {
  /** the number of the place that was pulled */
  id: number
  /** the places on either side that stay; null at an end of the way */
  before: number | null
  after: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line pulled over to a place: straight to it from the dot before, and straight on to the next one.
export function bentTo({ id, before, after }: Bend, { lat, lon }: Place): Correction {
  return {
    from: before === null ? id : before + 1,
    to: after === null ? id : after - 1,
    is: 'straight',
    put: { at: id, lat, lon },
    sure: true,
  }
}

// A dot taken away: the line goes straight from the one before it to the next.
export const straightOver = ({ before, after }: Record<'before' | 'after', number>): Correction => ({
  from: before + 1,
  to: after - 1,
  is: 'straight',
  sure: true,
})
