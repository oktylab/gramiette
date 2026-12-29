import { LIGHT, type Plan } from './houseLight'
import type { Corner, House } from './houses'

export interface Distances {
  /** metres to the nearest wall, below 0 inside a house */
  distance: Float32Array
  /** metres that the house of that wall is high */
  height: Float32Array
}

interface Point {
  x: number
  y: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Worked out from the walls themselves, not from their picture: that would give a wobbly edge.
export function distancesOf(houses: House[], { heights, perPx }: Plan): Distances {
  const { px, beyond, inside, outside } = LIGHT
  const reach = outside / perPx
  const squares = new Float32Array(px * px).fill(reach * reach)
  const height = new Float32Array(px * px)
  const size = px / (1 + 2 * beyond)
  const point = ({ x, y }: Corner): Point => ({ x: (x + beyond) * size - 0.5, y: (y + beyond) * size - 0.5 })
  for (const { rings, top } of houses) {
    const walls = rings.flatMap((ring) => ring.slice(1).map((next, i) => ({ from: ring[i] ?? next, next })))
    for (const { from, next } of walls) measure({ from: point(from), to: point(next), top, reach }, squares, height)
  }
  const distance = squares.map((square, i) => {
    const metres = Math.sqrt(square) * perPx
    return heights[i] ? -Math.min(inside, metres) : metres
  })
  return { distance, height: evened(height) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function measure(
  { from, to, top, reach }: { from: Point; to: Point; top: number; reach: number },
  squares: Float32Array,
  height: Float32Array,
): void {
  const { px } = LIGHT
  const [wayX, wayY] = [to.x - from.x, to.y - from.y]
  const long = wayX * wayX + wayY * wayY
  if (!long) return
  const [west, east] = [
    Math.max(0, Math.ceil(Math.min(from.x, to.x) - reach)),
    Math.min(px - 1, Math.max(from.x, to.x) + reach),
  ]
  const [north, south] = [
    Math.max(0, Math.ceil(Math.min(from.y, to.y) - reach)),
    Math.min(px - 1, Math.max(from.y, to.y) + reach),
  ]
  for (let y = north; y <= south; y++) {
    for (let x = west; x <= east; x++) {
      const along = Math.min(1, Math.max(0, ((x - from.x) * wayX + (y - from.y) * wayY) / long))
      const [offX, offY] = [x - from.x - along * wayX, y - from.y - along * wayY]
      const square = offX * offX + offY * offY
      const i = y * px + x
      if (square >= (squares[i] ?? 0)) continue
      squares[i] = square
      height[i] = top
    }
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Between two houses of another height there would be a line where the nearer one changes.
function evened(from: Float32Array): Float32Array {
  const { px } = LIGHT
  let layer = from
  for (const step of [1, px]) {
    const next = new Float32Array(layer.length)
    for (let i = 0; i < next.length; i++) {
      const here = layer[i] ?? 0
      const near = (by: number): number => layer[i + by] ?? here
      next[i] = (near(-2 * step) + near(-step) + here + near(step) + near(2 * step)) / 5
    }
    layer = next
  }
  return layer
}
