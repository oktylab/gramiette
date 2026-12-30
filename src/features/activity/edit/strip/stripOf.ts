import { clamp } from '@/domain/numbers'
import type { Tile } from '@/features/activity/edit/tiles/tilesOf'

// px: a part that an eye finds and a finger hits, and what lies between two of them. A long way with all its parts fits
// beside each other on a phone, and stays a picture of its time.
const LEAST = 32
const GAP = 2

export interface Laid {
  tile: Tile
  /** how long it took, also while an end of it is pulled */
  seconds: number
  left: number
  width: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The tiles side by side in so many px. A long stretch is wider than a short one, but none is too narrow to be hit; where
// they do not fit like that, the strip goes on and is pushed along.
export function stripOf(tiles: Tile[], room: number): Laid[] {
  const weights = tiles.map(({ began, ended }) => Math.sqrt(Math.max(1, ended - began)))
  const all = weights.reduce((sum, weight) => sum + weight, 0)
  const spare = Math.max(0, room - tiles.length * LEAST - (tiles.length - 1) * GAP)
  let left = 0
  return tiles.map((tile, i) => {
    const width = LEAST + (spare * (weights[i] ?? 0)) / all
    const laid = { tile, seconds: tile.ended - tile.began, left, width }
    left += width + GAP
    return laid
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How many px a second of the way lies from the beginning: within one tile time runs evenly.
export function pxAt(strip: Laid[], second: number): number {
  const at = strip.findLast(({ tile }) => tile.began <= second) ?? strip[0]
  if (!at) return 0
  const { began, ended } = at.tile
  return at.left + clamp((second - began) / Math.max(1, ended - began), 0, 1) * at.width
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The number of the place of the phone that lies at so many px. `times`: when it said each.
export function idAt(strip: Laid[], x: number, times: number[]): number {
  const at = strip.findLast(({ left }) => left <= x) ?? strip[0]
  if (!at) return 0
  const { began, ended, from, to } = at.tile
  const second = began + clamp((x - at.left) / at.width, 0, 1) * (ended - began)
  const next = times.findIndex((time, id) => id >= from && time >= second)
  return next < 0 ? to : Math.min(next, to)
}
