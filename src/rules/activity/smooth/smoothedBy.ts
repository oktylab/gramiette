import { ON_STREET, SMOOTH } from '@/config/smooth'
import { type Belief, type Kept, lookedBack, squared, told } from './believing'
import { Matrix } from './Matrix'
import type { XY } from './Plane'

// A street at one second: somebody is near it, on one side of its middle.
export interface Pull {
  /** the nearest place on its middle, and one metre to the left of it */
  foot: XY
  left: XY
  /** metres from the middle to where people walk; below 0 on the right */
  beside: number
  /** metres the map may be off */
  map: number
  /** from 0 to 1 */
  sureness: number
}

export interface Moment {
  /** seconds */
  t: number
  at: XY
  /** metres the signal may have drifted */
  drift: number
  isStanding: boolean
  /** the person said that they were exactly here */
  isFixed: boolean
  pull: Pull | null
}

// The numbers of the state: where somebody is, how fast they go, how far the signal has drifted, each to the east and to the
// north, and on which side of the street they walk, in shares of the usual distance.
const [EAST, NORTH, EASTWARD, NORTHWARD, DRIFT_EAST, DRIFT_NORTH, SIDE] = [0, 1, 2, 3, 4, 5, 6]
const START = { metres: 20, speed: 3 }
const FIXED_M = 0.1
const STANDS_MS = 0.1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A Kalman filter over the seconds and back again.
export function smoothedBy(moments: Moment[]): XY[] {
  const kept: Kept[] = []
  for (const [i, moment] of moments.entries()) kept.push(nextOf(kept[i - 1]?.known, moment, moments[i - 1]))
  return lookedBack(kept).map((state) => [state[EAST] ?? 0, state[NORTH] ?? 0])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nextOf(before: Belief | undefined, moment: Moment, last: Moment | undefined): Kept {
  const { drift, at } = moment
  if (!before || !last) {
    const spreads = [START.metres, START.metres, START.speed, START.speed, drift, drift, ON_STREET.side]
    const expected = { state: [...at, 0, 0, 0, 0, 0], doubt: Matrix.diagonal(spreads.map(squared)) }
    return { expected, known: seen(expected, moment), moved: new Matrix(spreads.length) }
  }
  const moved = movedOver(moment.t - last.t)
  const expected = { state: moved.times(before.state), doubt: moved.around(before.doubt) }
  addDoubt(expected.doubt, {
    seconds: moment.t - last.t,
    drift,
    speed: Math.hypot(before.state[EASTWARD] ?? 0, before.state[NORTHWARD] ?? 0),
  })
  return { expected, known: seen(expected, moment), moved }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Without a signal for long, nothing is known of how somebody went on: only that they were at both ends.
function movedOver(seconds: number): Matrix {
  const isLost = seconds > SMOOTH.lostAfter
  const [speed, drift, side] = [
    isLost ? 0 : 1,
    Math.exp(-seconds / SMOOTH.driftFor),
    Math.exp(-seconds / ON_STREET.sideFor),
  ]
  const moved = Matrix.diagonal([1, 1, speed, speed, drift, drift, side])
  if (isLost) return moved
  moved.add(EAST, EASTWARD, seconds)
  moved.add(NORTH, NORTHWARD, seconds)
  return moved
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addDoubt(doubt: Matrix, { seconds, drift, speed }: { seconds: number; drift: number; speed: number }): void {
  const { lostAfter, lostSpeed, turn, turnPerSpeed, driftFor } = SMOOTH
  const isLost = seconds > lostAfter
  const turns = squared(turn + turnPerSpeed * speed ** 2)
  for (const [place, pace, off] of [
    [EAST, EASTWARD, DRIFT_EAST],
    [NORTH, NORTHWARD, DRIFT_NORTH],
  ] as const) {
    doubt.add(place, place, isLost ? squared(lostSpeed * seconds) : (turns * seconds ** 3) / 3)
    doubt.add(pace, pace, isLost ? squared(START.speed) : turns * seconds)
    if (!isLost) doubt.add(place, pace, (turns * seconds ** 2) / 2)
    if (!isLost) doubt.add(pace, place, (turns * seconds ** 2) / 2)
    doubt.add(off, off, squared(drift) * (1 - Math.exp((-2 * seconds) / driftFor)))
  }
  doubt.add(SIDE, SIDE, squared(ON_STREET.side) * (1 - Math.exp((-2 * seconds) / ON_STREET.sideFor)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All that one second tells, one number after the other.
function seen(expected: Belief, moment: Moment): Belief {
  let now = expected
  const tell = (weights: Partial<Record<number, number>>, value: number, metres: number): void => {
    const all = expected.state.map((_, i) => weights[i] ?? 0)
    now = told(now, { weights: all, value, variance: squared(metres) }, SMOOTH.odd)
  }
  const { at, isFixed, isStanding, pull } = moment
  for (const [place, off, value] of [
    [EAST, DRIFT_EAST, at[0]],
    [NORTH, DRIFT_NORTH, at[1]],
  ] as const)
    tell(isFixed ? { [place]: 1 } : { [place]: 1, [off]: 1 }, value, isFixed ? FIXED_M : SMOOTH.shake)
  if (isStanding) for (const pace of [EASTWARD, NORTHWARD]) tell({ [pace]: 1 }, 0, STANDS_MS)
  if (pull) {
    const { foot, left, beside, map, sureness } = pull
    const middle = left[0] * foot[0] + left[1] * foot[1]
    tell({ [EAST]: left[0], [NORTH]: left[1], [SIDE]: -beside }, middle, Math.hypot(map, 1) / sureness)
  }
  return now
}
