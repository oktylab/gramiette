import { clamp } from './curves'
import { MIDDLE, PIVOT } from './mark.const'

type Ends = [x1: number, y1: number, x2: number, y2: number]

// A line with two round ends, on the grid of the mark. The needle is one too.
export interface Line {
  ends: Ends
  top: number
  low: number
  alpha: number
}

export interface Pose {
  /** degrees beside the needle */
  turn: number
  /** how long and how wide: 0 a short line, 1 the needle */
  long: number
  wide: number
  alpha: number
  /** degrees by which its lower end hangs behind */
  lag?: number
  /** degrees about the middle of the mark */
  spin?: number
  /** out from the middle of the dial, and up on the screen */
  up?: number
  jump?: number
}

const RAD = Math.PI / 180
// Where the lines of the mark end, from the middle of the dial.
const TOP = 250
const LOW = 200

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function lineOf({ turn, long, wide, alpha, lag = 0, spin = 0, up = 0, jump = 0 }: Pose): Line {
  const top = Math.max(6, 9.5 + 8.5 * wide)
  const low = clamp(9.5 - 0.5 * wide, 5, 12)
  const [x1, y1] = turned(onDial(turn, TOP - top + up), spin)
  const [x2, y2] = turned(onDial(turn - lag, LOW - Math.max(-0.2, long) * 100 + low + up), spin)
  return { ends: [x1, y1 - jump, x2, y2 - jump], top, low, alpha: clamp(alpha, 0, 1) }
}

const onDial = (degrees: number, far: number): [number, number] => [
  PIVOT.x + Math.sin(degrees * RAD) * far,
  PIVOT.y - Math.cos(degrees * RAD) * far,
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function turned([x, y]: [number, number], degrees: number): [number, number] {
  const [cos, sin] = [Math.cos(degrees * RAD), Math.sin(degrees * RAD)]
  const [aside, down] = [x - MIDDLE.x, y - MIDDLE.y]
  return [MIDDLE.x + aside * cos - down * sin, MIDDLE.y + aside * sin + down * cos]
}
