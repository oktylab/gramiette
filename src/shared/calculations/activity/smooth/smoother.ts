import { LINE_STATE, ON_STREET, SMOOTH } from '@/shared/config/activity/smooth'
import { type Belief, type KeptBelief, lookedBack, told } from './believing'
import { square } from '@/shared/utils/numbers'
import { Matrix } from './Matrix'
import type { XY } from './Plane'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface StreetPull {
  foot: XY
  left: XY
  beside: number
  map: number
  sureness: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Moment {
  t: number
  at: XY
  drift: number
  isStanding: boolean
  isFixed: boolean
  pull: StreetPull | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function smoothedBy(moments: Moment[]): XY[] {
  const kept: KeptBelief[] = []
  for (const [i, moment] of moments.entries()) kept.push(nextOf(kept[i - 1]?.known, moment, moments[i - 1]))
  return lookedBack(kept).map((state) => [state[LINE_STATE.east] ?? 0, state[LINE_STATE.north] ?? 0])
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nextOf(before: Belief | undefined, moment: Moment, last: Moment | undefined): KeptBelief {
  const { drift, at } = moment
  if (!before || !last) {
    const { startsWithin, startsAt } = SMOOTH
    const spreads = [startsWithin, startsWithin, startsAt, startsAt, drift, drift, ON_STREET.side]
    const expected = { state: [...at, 0, 0, 0, 0, 0], doubt: Matrix.diagonal(spreads.map(square)) }
    return { expected, known: seen(expected, moment), moved: new Matrix(spreads.length) }
  }
  const moved = movedOver(moment.t - last.t)
  const expected = { state: moved.times(before.state), doubt: moved.around(before.doubt) }
  addDoubt(expected.doubt, {
    seconds: moment.t - last.t,
    drift,
    speed: Math.hypot(before.state[LINE_STATE.eastward] ?? 0, before.state[LINE_STATE.northward] ?? 0),
  })
  return { expected, known: seen(expected, moment), moved }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function movedOver(seconds: number): Matrix {
  const isLost = seconds > SMOOTH.lostAfter
  const [speed, drift, side] = [
    isLost ? 0 : 1,
    Math.exp(-seconds / SMOOTH.driftFor),
    Math.exp(-seconds / ON_STREET.sideFor),
  ]
  const moved = Matrix.diagonal([1, 1, speed, speed, drift, drift, side])
  if (isLost) return moved
  moved.add(LINE_STATE.east, LINE_STATE.eastward, seconds)
  moved.add(LINE_STATE.north, LINE_STATE.northward, seconds)
  return moved
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addDoubt(doubt: Matrix, { seconds, drift, speed }: { seconds: number; drift: number; speed: number }): void {
  const { lostAfter, lostSpeed, turn, turnPerSpeed, driftFor, startsAt } = SMOOTH
  const { east, north, eastward, northward, driftEast, driftNorth, side } = LINE_STATE
  const isLost = seconds > lostAfter
  const turns = square(turn + turnPerSpeed * speed ** 2)
  for (const [place, pace, off] of [
    [east, eastward, driftEast],
    [north, northward, driftNorth],
  ] as const) {
    doubt.add(place, place, isLost ? square(lostSpeed * seconds) : (turns * seconds ** 3) / 3)
    doubt.add(pace, pace, isLost ? square(startsAt) : turns * seconds)
    if (!isLost) doubt.add(place, pace, (turns * seconds ** 2) / 2)
    if (!isLost) doubt.add(pace, place, (turns * seconds ** 2) / 2)
    doubt.add(off, off, square(drift) * (1 - Math.exp((-2 * seconds) / driftFor)))
  }
  doubt.add(side, side, square(ON_STREET.side) * (1 - Math.exp((-2 * seconds) / ON_STREET.sideFor)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function seen(expected: Belief, moment: Moment): Belief {
  const { east, north, eastward, northward, driftEast, driftNorth, side } = LINE_STATE
  let now = expected
  const tell = (weights: Partial<Record<number, number>>, value: number, metres: number): void => {
    const all = expected.state.map((_, i) => weights[i] ?? 0)
    now = told(now, { weights: all, value, variance: square(metres) }, SMOOTH.odd)
  }
  const { at, isFixed, isStanding, pull } = moment
  for (const [place, off, value] of [
    [east, driftEast, at[0]],
    [north, driftNorth, at[1]],
  ] as const)
    tell(isFixed ? { [place]: 1 } : { [place]: 1, [off]: 1 }, value, isFixed ? SMOOTH.fixed : SMOOTH.shake)
  if (isStanding) for (const pace of [eastward, northward]) tell({ [pace]: 1 }, 0, SMOOTH.stands)
  if (pull) {
    const { foot, left, beside, map, sureness } = pull
    const middle = left[0] * foot[0] + left[1] * foot[1]
    tell({ [east]: left[0], [north]: left[1], [side]: -beside }, middle, Math.hypot(map, 1) / sureness)
  }
  return now
}
