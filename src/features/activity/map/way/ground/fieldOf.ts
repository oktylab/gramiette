export interface Round {
  x: number
  y: number
  r: number
}

// For each corner of a net over some ground, how far it is from the edge; below 0 is inside.
export interface Field {
  values: Float32Array
  wide: number
  high: number
  /** metres between two corners */
  cell: number
  left: number
  top: number
}

// As shares of the smallest circle: how fine the net is, and how far around a corner is made even.
const FINE = 1 / 7
const EVEN = 0.75
// A net never has more corners than this.
const MOST = 14_000

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Some circles that lie over each other, as one ground. Where two of them meet they flow
// into each other like drops: a sharp corner there gets round. `melt` is how far, 1 as it was meant.
export function fieldOf(rounds: Round[], melt: number): Field {
  const least = Math.min(...rounds.map(({ r }) => r))
  const room = least * 1.1
  const left = Math.min(...rounds.map(({ x, r }) => x - r)) - room
  const top = Math.min(...rounds.map(({ y, r }) => y - r)) - room
  const right = Math.max(...rounds.map(({ x, r }) => x + r)) + room
  const bottom = Math.max(...rounds.map(({ y, r }) => y + r)) + room
  const cell = Math.max(least * FINE, Math.sqrt(((right - left) * (bottom - top)) / MOST))
  const [wide, high] = [Math.ceil((right - left) / cell) + 1, Math.ceil((bottom - top) / cell) + 1]
  const values = new Float32Array(wide * high)
  for (let i = 0; i < values.length; i++) {
    const [x, y] = [left + (i % wide) * cell, top + Math.floor(i / wide) * cell]
    let nearest = Infinity
    for (const round of rounds) nearest = Math.min(nearest, Math.hypot(x - round.x, y - round.y) - round.r)
    values[i] = nearest
  }
  const over = Math.round((least * EVEN * melt) / cell)
  const field = { values, wide, high, cell, left, top }
  for (const by of [1, wide, 1, wide]) even(field, by, over)
  // a round edge draws in a little when it is made even: so much goes back to it
  const drawnIn = (over * (over + 1) * cell ** 2) / (3 * least)
  for (let i = 0; i < values.length; i++) values[i] = (values[i] ?? 0) - drawnIn
  return field
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Each corner becomes the mean of those `over` before and after it, along the rows or down the columns.
function even({ values, wide, high }: Field, by: number, over: number): void {
  const [lines, long, step] = by === 1 ? [high, wide, wide] : [wide, high, 1]
  const line = new Float32Array(long)
  for (let i = 0; i < lines; i++) {
    for (let k = 0; k < long; k++) line[k] = values[i * step + k * by] ?? 0
    for (let k = 0; k < long; k++) {
      let sum = 0
      for (let near = k - over; near <= k + over; near++) sum += line[Math.min(long - 1, Math.max(0, near))] ?? 0
      values[i * step + k * by] = sum / (2 * over + 1)
    }
  }
}
