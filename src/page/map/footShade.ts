import type { Block } from './blocks'
import { type Mesh, pair, type Part, within, WRITTEN } from './houseMesh'
import type { Rim } from './outline'
import { isCut, shapeOf } from './shape'

// The pieces of a corner.
const PIECES = 2
const FACING = 127

// A corner of the band is six whole numbers of 16 bits: its place on the wall, which way the wall faces, whether it is
// the outer edge with the height of the house, and the middle of that house.
export const FOOT = {
  numbers: 6,
  /** metres that count as the whole height */
  highest: 63.5,
}

export interface FootShade extends Mesh {
  /** in the order of the parts of the houses */
  parts: { first: number; count: number }[]
}

// A band around each house, along the very line where its walls stand on the ground. The graphics chip gives it its width.
export function footShadeOf(blocks: Block[], parts: Part[], across: number): FootShade {
  const numbers: number[] = []
  const order: number[] = []
  const placed = (metres: number): number => within((metres / across - 0.5) / WRITTEN.place)

  function band(ring: Rim[], { top, middle }: Block): void {
    const first = numbers.length / FOOT.numbers
    const high = Math.min(1, top / FOOT.highest) * FACING
    for (const { x, y, east, south } of ring)
      for (const out of [0, FACING])
        numbers.push(
          placed(x),
          placed(y),
          pair(east * FACING, south * FACING),
          pair(out, high),
          placed(middle.x),
          placed(middle.y),
        )
    for (const [i, from] of ring.entries()) {
      const next = (i + 1) % ring.length
      const to = ring[next]
      if (!to || isCut(from, to, across)) continue
      const [a, b] = [first + 2 * i, first + 2 * next]
      order.push(a, a + 1, b, b, a + 1, b + 1)
    }
  }

  const bands = parts.map(({ part }) => {
    const first = order.length
    for (const block of blocks.filter((one) => one.part === part))
      for (const ring of shapeOf(block, PIECES, across).rims) band(ring, block)
    return { first, count: order.length - first }
  })
  return { corners: new Int16Array(numbers), order: new Uint32Array(order), parts: bands }
}
