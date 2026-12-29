import earcut, { deviation } from 'earcut'
import type { Block } from './blocks'
import { RIM, rounded, type Roundness } from './outline'

// How round a house is, in metres and as shares of it: like a block of hard clay, round at its edges
// and flat on its faces.
const CORNER = { most: 1.25, ofWide: 0.31 }
const EDGE = { most: 0.85, ofWide: 0.21, ofTop: 0.18 }
// An outline that crosses itself when it is made round is tried again with less.
const TRIES = [1, 0.5, 0.25, 0.1]
const SHARP: Roundness = { corner: 0, edge: 0, pieces: 0 }
// A roof may miss this share of its place.
const MISSED = 0.01

// The walls of a house seen from above.
interface Outline {
  rims: number[]
  /** the first rim after each ring of walls */
  ends: number[]
}

interface Shape extends Outline {
  /** the triangles of the roof, between the corners it has: a sharp corner is two rims, and one of the roof */
  order: number[]
  /** radius of the edge of the roof, in metres */
  edge: number
}

// The place of the roof: x and y of each corner, and where its yards begin.
interface Lid {
  flat: number[]
  holes: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// As round as the outline allows.
export function shapeOf(block: Block, pieces: number): Shape {
  if (pieces)
    for (const share of TRIES) {
      const soft = softnessOf(block, pieces, share)
      const outline = outlineWith(block, soft)
      const { order, isWhole } = roofOver(lidOf(outline))
      if (isWhole) return { ...outline, order, edge: soft.edge }
    }
  const outline = outlineWith(block, SHARP)
  return { ...outline, order: roofOver(lidOf(outline)).order, edge: 0 }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same walls without the triangles of the roof, which take the longest.
export function outlineOf(block: Block, pieces: number): Outline {
  for (const share of TRIES) {
    const outline = outlineWith(block, softnessOf(block, pieces, share))
    const lid = lidOf(outline)
    if ((!lid.holes.length && isBulging(lid.flat)) || roofOver(lid).isWhole) return outline
  }
  return outlineWith(block, SHARP)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function softnessOf({ wide, top }: Block, pieces: number, share: number): Roundness {
  const edge = share * Math.min(EDGE.most, EDGE.ofWide * wide, EDGE.ofTop * top)
  return { edge, corner: Math.max(edge, share * Math.min(CORNER.most, CORNER.ofWide * wide)), pieces }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function outlineWith({ rings }: Block, soft: Roundness): Outline {
  const rims: number[] = []
  const ends: number[] = []
  for (const ring of rings) {
    rounded(ring, soft, rims)
    ends.push(rims.length / RIM)
  }
  return { rims, ends }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lidOf({ rims, ends }: Outline): Lid {
  const flat: number[] = []
  const holes: number[] = []
  let first = 0
  for (const end of ends) {
    if (first) holes.push(flat.length / 2)
    for (let rim = first; rim < end; rim++) {
      if (rim > first && isAgain(rims, rim)) continue
      const [i, back] = [rim * RIM, rims[rim * RIM + 4] ?? 0]
      flat.push((rims[i] ?? 0) - (rims[i + 2] ?? 0) * back, (rims[i + 1] ?? 0) - (rims[i + 3] ?? 0) * back)
    }
    first = end
  }
  return { flat, holes }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function roofOver({ flat, holes }: Lid): { order: number[]; isWhole: boolean } {
  if (!holes.length && isBulging(flat)) return { order: fanOf(flat.length / 2), isWhole: true }
  const order = earcut(flat, holes)
  return { order, isWhole: order.length > 0 && deviation(flat, holes, 2, order) < MISSED }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whether a rim is the second one of a sharp corner, which only faces another way.
export function isAgain(rims: number[], rim: number): boolean {
  const i = rim * RIM
  return rims[i] === rims[i - RIM] && rims[i + 1] === rims[i - RIM + 1] && rims[i + 4] === rims[i - 1]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fanOf(corners: number): number[] {
  const order: number[] = []
  for (let i = 1; i + 1 < corners; i++) order.push(0, i, i + 1)
  return order
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Whether an outline turns to the left everywhere and goes around once. Most houses do, and need no search for triangles.
function isBulging(flat: number[]): boolean {
  const { length } = flat
  if (length < 6) return false
  let [x, y] = [flat[length - 2] ?? 0, flat[length - 1] ?? 0]
  let [east, south] = [x - (flat[length - 4] ?? 0), y - (flat[length - 3] ?? 0)]
  let changes = 0
  for (let i = 0; i < length; i += 2) {
    const [toX, toY] = [flat[i] ?? 0, flat[i + 1] ?? 0]
    const [nextEast, nextSouth] = [toX - x, toY - y]
    if (east * nextSouth - south * nextEast <= 0) return false
    if (nextEast < 0 !== east < 0) changes++
    x = toX
    y = toY
    east = nextEast
    south = nextSouth
  }
  return changes === 2
}
