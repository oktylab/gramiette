import type { Dot } from './screenLines'

interface Bend {
  from: { x: number; y: number }
  over: Dot
  to: { x: number; y: number }
}

// px between two places of the drawn line, and how far around one its direction is taken
const APART = 3.5
const AROUND = 9

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The line as somebody walks it: round at the corners, not from one place of the phone to the next with a ruler.
export function bendsOf(piece: Dot[]): Bend[] {
  const middle = (one: Dot, other: Dot): Bend['from'] => ({ x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 })
  return piece.map((over, i) => {
    const [before, after] = [piece[i - 1], piece[i + 1]]
    return { from: before ? middle(before, over) : over, over, to: after ? middle(over, after) : over }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// So many px to the right of where somebody went, so that the way there and the way back on the same street lie side by side.
export function toTheRight(piece: Dot[], px: number): Dot[] {
  const last = piece.length - 1
  const kept: Dot[] = []
  for (const [i, dot] of piece.entries()) {
    const before = kept.at(-1)
    if (!before || i === last || Math.hypot(dot.x - before.x, dot.y - before.y) >= APART) kept.push(dot)
  }
  if (!px) return kept
  return kept.map((dot, i) => {
    const near = (by: 1 | -1): Dot => {
      let at = i
      while (kept[at + by] && farOf(kept[at] ?? dot, dot) < AROUND) at += by
      return kept[at] ?? dot
    }
    const [one, other] = [near(-1), near(1)]
    const far = farOf(one, other) || 1
    return { ...dot, x: dot.x - ((other.y - one.y) / far) * px, y: dot.y + ((other.x - one.x) / far) * px }
  })
}

const farOf = (one: Dot, other: Dot): number => Math.hypot(one.x - other.x, one.y - other.y)
