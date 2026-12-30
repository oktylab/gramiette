import type { Field } from './fieldOf'

interface Corner {
  x: number
  y: number
}

// The edges of a square of the net, by the corners of it that are inside: 1, 2, 4 and 8 from the top left on with the clock.
// Each pair is one line, from the edge it comes in at to the one it goes out.
const [TOP, RIGHT, BOTTOM, LEFT] = [0, 1, 2, 3]
const LINES: Record<number, [number, number][]> = {
  1: [[LEFT, TOP]],
  2: [[TOP, RIGHT]],
  3: [[LEFT, RIGHT]],
  4: [[RIGHT, BOTTOM]],
  5: [
    [LEFT, TOP],
    [RIGHT, BOTTOM],
  ],
  6: [[TOP, BOTTOM]],
  7: [[LEFT, BOTTOM]],
  8: [[BOTTOM, LEFT]],
  9: [[BOTTOM, TOP]],
  10: [
    [TOP, RIGHT],
    [BOTTOM, LEFT],
  ],
  11: [[BOTTOM, RIGHT]],
  12: [[RIGHT, LEFT]],
  13: [[RIGHT, TOP]],
  14: [[TOP, LEFT]],
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The lines around everything below 0, each closed.
export function outlineOf(field: Field): Corner[][] {
  const { wide, high } = field
  const next = new Map<number, number>()
  for (let row = 0; row < high - 1; row++) {
    for (let column = 0; column < wide - 1; column++) {
      for (const [from, to] of LINES[insideOf(field, row, column)] ?? [])
        next.set(edgeAt(wide, row, column, from), edgeAt(wide, row, column, to))
    }
  }
  const outlines: Corner[][] = []
  for (let [begin] = next.keys(); begin !== undefined; [begin] = next.keys()) {
    const outline: Corner[] = []
    for (let edge: number | undefined = begin; edge !== undefined;) {
      const after: number | undefined = next.get(edge)
      next.delete(edge)
      if (after !== undefined) outline.push(crossing(field, edge))
      edge = after
    }
    outlines.push(outline)
  }
  return outlines
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function insideOf({ values, wide }: Field, row: number, column: number): number {
  const at = row * wide + column
  return [at, at + 1, at + wide + 1, at + wide].reduce((all, i, bit) => all + ((values[i] ?? 0) < 0 ? 1 << bit : 0), 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Two squares share an edge, so it has one number: twice that of the corner it begins at, and one more where it goes down.
function edgeAt(wide: number, row: number, column: number, side: number): number {
  const at = row * wide + column
  if (side === TOP) return 2 * at
  if (side === BOTTOM) return 2 * (at + wide)
  return 2 * (side === LEFT ? at : at + 1) + 1
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function crossing({ values, wide, cell, left, top }: Field, edge: number): Corner {
  const at = edge >> 1
  const isDown = edge % 2 === 1
  const [one = 0, other = 0] = [values[at], values[at + (isDown ? wide : 1)]]
  const share = one === other ? 0.5 : one / (one - other)
  const [column, row] = [at % wide, Math.floor(at / wide)]
  return { x: left + (column + (isDown ? 0 : share)) * cell, y: top + (row + (isDown ? share : 0)) * cell }
}
