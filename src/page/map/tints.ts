import { type Point, WALL } from './building/outline'

// So many colours a house can have, one after the other around the circle of hues.
export const TINTS = 12
// Houses closer than this, in metres, are neighbours.
const NEAR_M = 9
// Metres that a square of the search is wide.
const SQUARE_M = 40
// More squares than any column has.
const ROW = 65_536
// Neighbours are so many colours apart, or as far as there is one left.
const APART = [3, 2, 1]
// For each of those, and each colour, the ones that are closer to it: one bit for each colour.
const CLOSER = APART.map((apart) =>
  Array.from({ length: TINTS }, (_, tint) =>
    Array.from({ length: 2 * apart - 1 }, (_step, i) => 1 << ((tint + TINTS + i + 1 - apart) % TINTS)).reduce(
      (all, bit) => all | bit,
    ),
  ),
)
// Two tiles draw the two halves of a house on their line, and tell it by where it crosses, to so many metres.
const SAME_M = 8

export interface Placed {
  rings: number[][]
  middle: Point
}

interface Box {
  west: number
  east: number
  north: number
  south: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A colour for each house, by chance but always the same one, and never that of a neighbour.
export function tintsOf(houses: Placed[], across: number): number[] {
  const boxes = houses.map(({ rings }) => boxOf(rings[0] ?? []))
  const tints = houses.map(({ rings }) => crossing(rings[0] ?? [], across))
  const squares = new Map<number, number[]>()
  for (const [i, box] of boxes.entries())
    eachSquare(box, 0, (key) => {
      const square = squares.get(key)
      if (square) square.push(i)
      else squares.set(key, [i])
    })

  for (const [i, box] of boxes.entries()) {
    if (tints[i] !== null) continue
    const middle = houses[i]?.middle
    const near: number[] = []
    eachSquare(box, NEAR_M, (key) => {
      for (const other of squares.get(key) ?? []) {
        const [tint, there] = [tints[other], boxes[other]]
        if (typeof tint === 'number' && there && isNear(box, there)) near.push(tint)
      }
    })
    tints[i] = freeOf(near, middle ? chanceOf(middle.x, middle.y) : 0)
  }
  return tints.map((tint) => tint ?? 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function freeOf(near: number[], first: number): number {
  for (const closer of CLOSER) {
    let taken = 0
    for (const tint of near) taken |= closer[tint] ?? 0
    for (let i = 0; i < TINTS; i++) {
      const tint = (first + i * 5) % TINTS
      if (!(taken & (1 << tint))) return tint
    }
  }
  return first
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The colour of a house on the line between two tiles, null for every other one.
function crossing(ring: number[], across: number): number | null {
  let [x, y] = [ring[ring.length - WALL] ?? 0, ring[ring.length - WALL + 1] ?? 0]
  for (let i = 0; i < ring.length; i += WALL) {
    const [toX, toY] = [ring[i] ?? 0, ring[i + 1] ?? 0]
    for (let line = 0; line <= across; line += across) {
      if (x < line !== toX < line) return chanceOf(0, y + ((toY - y) * (line - x)) / (toX - x))
      if (y < line !== toY < line) return chanceOf(x + ((toX - x) * (line - y)) / (toY - y), 0)
    }
    x = toX
    y = toY
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same number for the same place.
function chanceOf(x: number, y: number): number {
  const mixed =
    Math.imul(Math.round(x / SAME_M) + 7919, 0x9e3779b1) ^ Math.imul(Math.round(y / SAME_M) + 104729, 0x85ebca6b)
  return ((mixed ^ (mixed >>> 15)) >>> 0) % TINTS
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function boxOf(ring: number[]): Box {
  const box = { west: Infinity, east: -Infinity, north: Infinity, south: -Infinity }
  for (let i = 0; i < ring.length; i += WALL) {
    const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
    box.west = Math.min(box.west, x)
    box.east = Math.max(box.east, x)
    box.north = Math.min(box.north, y)
    box.south = Math.max(box.south, y)
  }
  return box
}

const isNear = (one: Box, other: Box): boolean =>
  one.west - NEAR_M < other.east &&
  other.west - NEAR_M < one.east &&
  one.north - NEAR_M < other.south &&
  other.north - NEAR_M < one.south

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function eachSquare({ west, east, north, south }: Box, more: number, found: (key: number) => void): void {
  const [top, bottom] = [Math.floor((north - more) / SQUARE_M), Math.floor((south + more) / SQUARE_M)]
  const right = Math.floor((east + more) / SQUARE_M)
  for (let x = Math.floor((west - more) / SQUARE_M); x <= right; x++)
    for (let y = top; y <= bottom; y++) found(x * ROW + y)
}
