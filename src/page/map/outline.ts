// In metres. Walls run so that the house lies on their left, those of a yard as well.
export interface Point {
  x: number
  y: number
}

// A place on a rounded outline, which way the wall faces there, and how far the edge of the roof stands back from it.
export interface Rim extends Point {
  east: number
  south: number
  back: number
}

export interface Roundness {
  /** radius of a corner */
  corner: number
  /** radius of the edge of the roof */
  edge: number
  /** pieces that a right angle is drawn with; 0 leaves it sharp */
  pieces: number
}

type IsCut = (from: Point, to: Point) => boolean

const SAME_M = 0.05
// Less of a turn than this is a wall that goes on, and a spike is no sharper than the other.
const STRAIGHT = 0.09
const SPIKE = 3.05
// A corner takes no more of a wall than this.
const SHARE = 0.4

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without corners that lie on the one before or in the middle of a straight wall.
export function cleaned(ring: Point[]): Point[] {
  let left = ring
  for (;;) {
    const at = left.findIndex((_, i) => left.length > 2 && isNeedless(left, i))
    if (at < 0) return left
    left = left.toSpliced(at, 1)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isNeedless(ring: Point[], i: number): boolean {
  const { before, corner, after } = around(ring, i)
  const long = Math.hypot(after.x - before.x, after.y - before.y)
  if (Math.hypot(corner.x - before.x, corner.y - before.y) < SAME_M || long < SAME_M) return true
  const beside = (after.x - before.x) * (before.y - corner.y) - (before.x - corner.x) * (after.y - before.y)
  return Math.abs(beside) / long < SAME_M
}

// Above 0 where the inside lies on the left.
export const areaOf = (ring: Point[]): number =>
  ring.reduce((sum, { x, y }, i) => {
    const { after } = around(ring, i)
    return sum + x * after.y - after.x * y
  }, 0) / 2

export const lengthOf = (ring: Point[]): number =>
  ring.reduce((sum, { x, y }, i) => {
    const { after } = around(ring, i)
    return sum + Math.hypot(after.x - x, after.y - y)
  }, 0)

// Every corner as an arc. A wall cut off at the end of a tile stays as it is, for the house goes on beyond it.
export const rounded = (ring: Point[], by: Roundness, isCut: IsCut): Rim[] =>
  ring.flatMap((_, i) => cornerOf(around(ring, i), by, isCut))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cornerOf({ before, corner, after }: Around, by: Roundness, isCut: IsCut): Rim[] {
  const [come, go] = [wayTo(before, corner), wayTo(corner, after)]
  const turn = Math.atan2(come.x * go.y - come.y * go.x, come.x * go.x + come.y * go.y)
  const facing = { x: come.y, y: -come.x }
  const isEnd = isCut(before, corner) || isCut(corner, after)
  const rim = (at: Point, angle: number, back: number): Rim => {
    const { x, y } = turned(facing, angle)
    return { ...at, east: x, south: y, back }
  }
  if (Math.abs(turn) < STRAIGHT) return [rim(corner, turn / 2, isEnd ? 0 : by.edge)]
  if (isEnd || !by.pieces) return [rim(corner, 0, 0), rim(corner, turn, 0)]

  const side = Math.sign(turn)
  const half = Math.tan(Math.min(Math.abs(turn), SPIKE) / 2)
  // a corner that goes inwards is filled, and only half as wide
  const wanted = (side > 0 ? by.corner : by.corner / 2) * half
  const taken = Math.min(wanted, SHARE * come.long, SHARE * go.long, 2 * by.corner)
  const radius = taken / half
  const middle = {
    x: corner.x - come.x * taken - facing.x * radius * side,
    y: corner.y - come.y * taken - facing.y * radius * side,
  }
  const back = side > 0 ? Math.min(by.edge, radius) : by.edge
  const pieces = Math.max(1, Math.round((by.pieces * Math.abs(turn)) / (Math.PI / 2)))
  return Array.from({ length: pieces + 1 }, (_, j) => {
    const angle = (turn * j) / pieces
    const out = turned(facing, angle)
    return rim({ x: middle.x + out.x * radius * side, y: middle.y + out.y * radius * side }, angle, back)
  })
}

interface Around {
  before: Point
  corner: Point
  after: Point
}

const NOWHERE = { x: 0, y: 0 }

const around = (ring: Point[], i: number): Around => ({
  before: ring.at(i - 1) ?? NOWHERE,
  corner: ring[i] ?? NOWHERE,
  after: ring[(i + 1) % ring.length] ?? NOWHERE,
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function wayTo(from: Point, to: Point): Point & { long: number } {
  const long = Math.hypot(to.x - from.x, to.y - from.y)
  return { x: (to.x - from.x) / long, y: (to.y - from.y) / long, long }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function turned({ x, y }: Point, by: number): Point {
  const [cos, sin] = [Math.cos(by), Math.sin(by)]
  return { x: x * cos - y * sin, y: x * sin + y * cos }
}
