import { SUN } from '@/config/map'
import { LIGHT, type Plan } from './houseLight'

const DEGREE = Math.PI / 180
// The sun as wide as a large soft lamp: its middle and four places on its edge, in degrees.
const WIDE = 5
const RAYS = [
  [0, 0],
  [-WIDE, 0],
  [WIDE, 0],
  [0, -WIDE],
  [0, WIDE],
] as const
const NOTHING_M = -24

export interface Shadows {
  /** metres above the ground up to which a place lies in shadow, as the places of the sun see it on average */
  mean: Float32Array
  /** how far they are apart: more, the longer the shadow has fallen */
  spread: Float32Array
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shadowsOf(plan: Plan): Shadows {
  const { px } = LIGHT
  const mean = new Float32Array(px * px)
  const spread = new Float32Array(px * px)
  for (const [aside, down] of RAYS) cast(plan, { from: SUN.from + aside, down: SUN.down + down }, { mean, spread })
  for (let i = 0; i < mean.length; i++) {
    const middle = (mean[i] ?? 0) / RAYS.length
    mean[i] = middle
    spread[i] = Math.sqrt(Math.max(0, (spread[i] ?? 0) / RAYS.length - middle * middle))
  }
  return { mean, spread }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The sun stands in the north, so each row only asks the one above it, a little towards the sun. A place is asked before
// its own house counts, or each roof would lie in its own shadow. Adds up the heights and their squares.
function cast({ heights, perPx }: Plan, sun: typeof SUN, { mean, spread }: Shadows): void {
  const { px, below } = LIGHT
  const aside = Math.tan(sun.from * DEGREE)
  const lower = (Math.hypot(1, aside) * perPx) / Math.tan(sun.down * DEGREE)
  const left = Math.floor(aside)
  const share = aside - left
  let above = new Float32Array(px).fill(NOTHING_M)
  let row = new Float32Array(px)
  for (let y = 0; y < px; y++) {
    for (let x = 0; x < px; x++) {
      const one = above[Math.max(0, x + left)] ?? NOTHING_M
      const two = above[Math.max(0, x + left + 1)] ?? NOTHING_M
      const fallen = Math.max(NOTHING_M, one * (1 - share) + two * share - lower)
      const i = y * px + x
      const seen = Math.max(-below, fallen)
      mean[i] = (mean[i] ?? 0) + seen
      spread[i] = (spread[i] ?? 0) + seen * seen
      row[x] = Math.max(heights[i] || NOTHING_M, fallen)
    }
    const next = above
    above = row
    row = next
  }
}
