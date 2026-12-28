// Origin: openGym, AGPL-3.0. The idea of the row and its limits (its use-swipe-row.js).
// What a finger does to a row it moves sideways. Below zero is toward the start of the line, where a row is deleted,
// above it toward the end, where it is copied. Speeds are in px a second.
const EDGE_PX = 24
const SLOP_PX = 8
const SIDEWAYS_RATIO = 1.5
// How far a row stays open on its button, and from where on it does.
export const REVEAL_PX = 76
const OPEN_FROM_PX = 40
const FLING = 500
const RESISTANCE = 0.35
// How far a row gives toward a side that has no action.
export const BAND = 14
// As shares of the row's width: let go beyond `held` and it acts, thrown beyond `flung` too.
const ACTS_AT = { delete: { held: 0.6, flung: 0.4 }, copy: { held: 0.4, flung: 0.25 } }

export type Side = 'delete' | 'copy'
export type Sides = Record<Side, boolean>

const BOTH: Sides = { delete: true, copy: true }

export const sideOf = (offset: number): Side => (offset < 0 ? 'delete' : 'copy')

// The very edge belongs to the phone's own way back.
export const inEdgeZone = (x: number, width: number): boolean => x < EDGE_PX || x > width - EDGE_PX

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null while the finger has not gone far enough to tell.
export function axisOf(dx: number, dy: number): 'x' | 'y' | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP_PX) return null
  return Math.abs(dx) > SIDEWAYS_RATIO * Math.abs(dy) ? 'x' : 'y'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// With the finger up to the point where letting go acts, then at a third of the pace, never past the row's own width.
export function shapeOffset(raw: number, width: number, can = BOTH): number {
  const side = sideOf(raw)
  const gone = Math.abs(raw)
  if (!can[side]) return Math.sign(raw) * Math.min(BAND, gone * RESISTANCE)
  const actsAt = ACTS_AT[side].held * width
  return Math.sign(raw) * Math.min(width, gone <= actsAt ? gone : actsAt + (gone - actsAt) * RESISTANCE)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The side that acts when the finger lets go here, if any.
export function armedFor(offset: number, width: number, can = BOTH): Side | null {
  const side = sideOf(offset)
  // half a pixel, because the browser rounds
  return offset !== 0 && can[side] && Math.abs(offset) >= ACTS_AT[side].held * width - 0.5 ? side : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A flick back the other way always closes.
export function commitFor(offset: number, width: number, speed = 0, can = BOTH): Side | 'open' | 'close' {
  const side = sideOf(offset)
  const gone = Math.abs(offset)
  const outward = offset < 0 ? -speed : speed
  if (offset === 0 || !can[side]) return 'close'
  if (armedFor(offset, width, can) || (gone >= ACTS_AT[side].flung * width && outward > FLING)) return side
  return outward >= -FLING && gone >= OPEN_FROM_PX ? 'open' : 'close'
}
