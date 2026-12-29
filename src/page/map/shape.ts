import earcut, { deviation } from 'earcut'
import type { Block } from './blocks'
import { type Point, type Rim, rounded, type Roundness } from './outline'

// How round a house is, in metres and as shares of it: like a block of hard clay whose edges were taken off with a tool, so
// that its faces stay flat.
const CORNER = { most: 0.6, ofWide: 0.1 }
const EDGE = { most: 0.38, ofWide: 0.07, ofTop: 0.08 }
// An outline that crosses itself when it is made round is tried again with less.
const TRIES = [1, 0.5, 0.25, 0.1]
// A roof may miss this share of its place.
const MISSED = 0.01

export interface Shape {
  /** the walls, seen from above */
  rims: Rim[][]
  /** the triangles of the roof */
  order: number[]
  /** radius of the edge of the roof, in metres */
  edge: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A house seen from above, as round as its outline allows. Its walls and the shade at their foot are both made from it.
export function shapeOf(block: Block, pieces: number, across: number): Shape {
  const make = (share: number): Shape & { isWhole: boolean } => {
    const soft = softnessOf(block, pieces, share)
    const rims = block.rings.map((ring) => rounded(ring, soft, (from, to) => isCut(from, to, across)))
    return { rims, edge: soft.edge, ...roofOf(rims) }
  }
  for (const share of TRIES) {
    const shape = make(share)
    if (shape.isWhole) return shape
  }
  return make(0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The tile ends here and the house does not.
export function isCut(from: Point, to: Point, across: number): boolean {
  const isEnd = (a: number, b: number): boolean => Math.abs(a - b) < 0.01 && (a < 0 || a > across)
  return isEnd(from.x, to.x) || isEnd(from.y, to.y)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function softnessOf({ wide, top }: Block, pieces: number, share: number): Roundness {
  if (!pieces || !share) return { corner: 0, edge: 0, pieces: 0 }
  const edge = share * Math.min(EDGE.most, EDGE.ofWide * wide, EDGE.ofTop * top)
  return { edge, corner: Math.max(edge, share * Math.min(CORNER.most, CORNER.ofWide * wide)), pieces }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function roofOf(rims: Rim[][]): { order: number[]; isWhole: boolean } {
  const flat: number[] = []
  const holes: number[] = []
  for (const ring of rims) {
    if (flat.length) holes.push(flat.length / 2)
    for (const { x, y, east, south, back } of ring) flat.push(x - east * back, y - south * back)
  }
  const order = earcut(flat, holes)
  return { order, isWhole: order.length > 0 && deviation(flat, holes, 2, order) < MISSED }
}
