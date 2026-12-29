import type { Point } from './outline'

// So many colours a house can have, one after the other around the circle of hues.
export const TINTS = 12
// Houses closer than this, in metres, are neighbours.
const NEAR_M = 9
// Metres that a square of the search is wide.
const SQUARE_M = 40
// Neighbours are this many colours apart, or as far as there is one left.
const APART = [3, 2, 1]
// Two tiles draw the two halves of a house on their line, and tell it by where it crosses, to so many metres.
const SAME_M = 8

export interface Placed {
  rings: Point[][]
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
  const tints: (number | null)[] = houses.map(({ rings }) => crossing(rings[0] ?? [], across))
  const squares = new Map<string, number[]>()
  for (const [i, box] of boxes.entries())
    for (const key of squaresOf(box, 0)) squares.set(key, [...(squares.get(key) ?? []), i])

  for (const [i, box] of boxes.entries()) {
    if (tints[i] !== null) continue
    const near = new Set(squaresOf(box, NEAR_M).flatMap((key) => squares.get(key) ?? []))
    const taken = [...near].flatMap((other) => {
      const [tint, there] = [tints[other], boxes[other]]
      return typeof tint === 'number' && there && isNear(box, there) ? [tint] : []
    })
    tints[i] = freeOf(taken, chanceOf(houses[i]?.middle ?? { x: i, y: i }))
  }
  return tints.map((tint) => tint ?? 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function freeOf(taken: number[], first: number): number {
  const all = Array.from({ length: TINTS }, (_, i) => (first + i * 5) % TINTS)
  for (const apart of APART) {
    const free = all.find((tint) => taken.every((other) => between(tint, other) >= apart))
    if (free !== undefined) return free
  }
  return first
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How far two colours are from each other around the circle.
function between(one: number, other: number): number {
  const steps = Math.abs(one - other)
  return Math.min(steps, TINTS - steps)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The colour of a house on the line between two tiles, null for every other one.
function crossing(ring: Point[], across: number): number | null {
  for (const [i, to] of ring.entries()) {
    const from = ring.at(i - 1) ?? to
    for (const line of [0, across]) {
      if (from.x < line !== to.x < line)
        return chanceOf({ x: 0, y: from.y + ((to.y - from.y) * (line - from.x)) / (to.x - from.x) })
      if (from.y < line !== to.y < line)
        return chanceOf({ x: from.x + ((to.x - from.x) * (line - from.y)) / (to.y - from.y), y: 0 })
    }
  }
  return null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same number for the same place.
function chanceOf({ x, y }: Point): number {
  const mixed =
    Math.imul(Math.round(x / SAME_M) + 7919, 0x9e3779b1) ^ Math.imul(Math.round(y / SAME_M) + 104729, 0x85ebca6b)
  return ((mixed ^ (mixed >>> 15)) >>> 0) % TINTS
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function boxOf(ring: Point[]): Box {
  const box = { west: Infinity, east: -Infinity, north: Infinity, south: -Infinity }
  for (const { x, y } of ring) {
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
function squaresOf({ west, east, north, south }: Box, more: number): string[] {
  const steps = (from: number, to: number): number[] => {
    const first = Math.floor((from - more) / SQUARE_M)
    return Array.from({ length: Math.floor((to + more) / SQUARE_M) - first + 1 }, (_, i) => first + i)
  }
  return steps(west, east).flatMap((x) => steps(north, south).map((y) => `${x}/${y}`))
}
