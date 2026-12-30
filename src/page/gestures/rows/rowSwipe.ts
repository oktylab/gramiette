export const SLOP_PX = 8

export const REVEAL_PX = 76

const EDGE_PX = 24

const SIDEWAYS_RATIO = 1.5

const OPEN_FROM_PX = 40

const FLING = 500

const RESISTANCE = 0.35

const BAND = 14

const ACTS_AT = { delete: { held: 0.6, flung: 0.4 }, copy: { held: 0.4, flung: 0.25 } }

const BOTH: Sides = { delete: true, copy: true }

export type Side = 'delete' | 'copy'

export type Sides = Record<Side, boolean>

export const sideOf = (offset: number): Side => (offset < 0 ? 'delete' : 'copy')

export const inEdgeZone = (x: number, width: number): boolean => x < EDGE_PX || x > width - EDGE_PX

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function axisOf(dx: number, dy: number): 'x' | 'y' | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP_PX) return null
  return Math.abs(dx) > SIDEWAYS_RATIO * Math.abs(dy) ? 'x' : 'y'
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shapeOffset(raw: number, width: number, can = BOTH): number {
  const side = sideOf(raw)
  const gone = Math.abs(raw)
  if (!can[side]) return Math.sign(raw) * Math.min(BAND, gone * RESISTANCE)
  const actsAt = ACTS_AT[side].held * width
  return Math.sign(raw) * Math.min(width, gone <= actsAt ? gone : actsAt + (gone - actsAt) * RESISTANCE)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function armedFor(offset: number, width: number, can = BOTH): Side | null {
  const side = sideOf(offset)
  return offset !== 0 && can[side] && Math.abs(offset) >= ACTS_AT[side].held * width - 0.5 ? side : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function commitFor(offset: number, width: number, speed = 0, can = BOTH): Side | 'open' | 'close' {
  const side = sideOf(offset)
  const gone = Math.abs(offset)
  const outward = offset < 0 ? -speed : speed
  if (offset === 0 || !can[side]) return 'close'
  if (armedFor(offset, width, can) || (gone >= ACTS_AT[side].flung * width && outward > FLING)) return side
  return outward >= -FLING && gone >= OPEN_FROM_PX ? 'open' : 'close'
}
