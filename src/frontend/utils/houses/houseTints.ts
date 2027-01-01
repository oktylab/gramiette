import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { HOUSE_OUTLINE, HOUSE_TINTS } from '@/frontend/config/houses/houseMesh'
import { type HouseBox, boxOf } from './houseOutline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Placed {
  rings: number[][]
  middle: UiPoint
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function houseTints(houses: Placed[], across: number): number[] {
  const boxes = houses.map(({ rings }) => boxOf(rings[0] ?? []))
  const tints = houses.map(({ rings }) => crossing(rings[0] ?? [], across))
  const closer = [3, 2, 1].map(tintsWithin)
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
    eachSquare(box, HOUSE_TINTS.nearM, (key) => {
      for (const other of squares.get(key) ?? []) {
        const [tint, there] = [tints[other], boxes[other]]
        if (typeof tint === 'number' && there && isNear(box, there)) near.push(tint)
      }
    })
    tints[i] = freeOf(near, closer, middle ? chanceOf(middle.x, middle.y) : 0)
  }
  return tints.map((tint) => tint ?? 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function tintsWithin(apart: number): number[] {
  const { count } = HOUSE_TINTS
  return Array.from({ length: count }, (_, tint) =>
    Array.from({ length: 2 * apart - 1 }, (_step, i) => 1 << ((tint + count + i + 1 - apart) % count)).reduce(
      (all, bit) => all | bit,
    ),
  )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function freeOf(near: number[], closer: number[][], first: number): number {
  for (const beside of closer) {
    let taken = 0
    for (const tint of near) taken |= beside[tint] ?? 0
    for (let i = 0; i < HOUSE_TINTS.count; i++) {
      const tint = (first + i * 5) % HOUSE_TINTS.count
      if (!(taken & (1 << tint))) return tint
    }
  }
  return first
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function crossing(ring: number[], across: number): number | null {
  let [x, y] = [
    ring[ring.length - HOUSE_OUTLINE.wallNumbers] ?? 0,
    ring[ring.length - HOUSE_OUTLINE.wallNumbers + 1] ?? 0,
  ]
  for (let i = 0; i < ring.length; i += HOUSE_OUTLINE.wallNumbers) {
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
function chanceOf(x: number, y: number): number {
  const { sameM } = HOUSE_TINTS
  const mixed =
    Math.imul(Math.round(x / sameM) + 7919, 0x9e3779b1) ^ Math.imul(Math.round(y / sameM) + 104729, 0x85ebca6b)
  return ((mixed ^ (mixed >>> 15)) >>> 0) % HOUSE_TINTS.count
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isNear = (one: HouseBox, other: HouseBox): boolean =>
  one.west - HOUSE_TINTS.nearM < other.east &&
  other.west - HOUSE_TINTS.nearM < one.east &&
  one.north - HOUSE_TINTS.nearM < other.south &&
  other.north - HOUSE_TINTS.nearM < one.south

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function eachSquare({ west, east, north, south }: HouseBox, more: number, found: (key: number) => void): void {
  const { squareM } = HOUSE_TINTS
  const [top, bottom] = [Math.floor((north - more) / squareM), Math.floor((south + more) / squareM)]
  const right = Math.floor((east + more) / squareM)
  for (let x = Math.floor((west - more) / squareM); x <= right; x++)
    for (let y = top; y <= bottom; y++) found(x * HOUSE_TINTS.row + y)
}
