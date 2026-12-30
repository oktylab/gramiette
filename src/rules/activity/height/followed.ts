import { BY_AIR, BY_MAP, BY_SATELLITES, HEIGHT } from '@/config/height'
import { type Belief, type Kept, lookedBack, squared, surpriseOf, told } from '@/rules/activity/smooth/believing'
import { Matrix } from '@/rules/activity/smooth/Matrix'
import type { Habits } from './habitsOf'
import type { HeightSaid } from './HeightSaid'

// The numbers of the state: how high somebody is, how steep it goes on, and by how much each of the three is off: the air for
// its weather, satellites for as long as they wander and all along, and the map around here.
const [HIGH, SLOPE, WEATHER, WANDER, LEVEL, MAP] = [0, 1, 2, 3, 4, 5]
// The weather and the height of a place make hundreds of metres.
const ANY_M = 300

// What is known of a whole way before it is followed.
interface Whole extends Habits {
  /** metres that the map may be wrong here */
  mapOff: number
}

interface Source {
  /** what is in its number beside the height */
  off: number[]
  shakes: (said: HeightSaid) => number
}

const SOURCES: Record<'air' | 'satellites' | 'map', Source> = {
  air: { off: [WEATHER], shakes: () => BY_AIR.shakes },
  satellites: { off: [WANDER, LEVEL], shakes: ({ acc }) => BY_SATELLITES.shakes + BY_SATELLITES.perMetreOff * acc },
  map: { off: [MAP], shakes: () => BY_MAP.shakes },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How high each place is, by a Kalman filter over a whole way and back again. Whoever is missing says nothing, and how far it
// is off is still known when it comes back.
export function followed(all: HeightSaid[], whole: Whole): number[] {
  const kept: Kept[] = []
  const doubted = { air: 0, satellites: 0, map: 0 }
  for (const [i, said] of all.entries()) {
    const [before, last] = [kept[i - 1]?.known, all[i - 1]]
    const moved = last ? movedOver(said, last) : new Matrix(6)
    const expected = before && last ? expectedAfter(before, { ...whole, said, last, moved }) : startOf(all, whole)
    let known = expected
    for (const by of ['air', 'satellites', 'map'] as const) {
      const value = said[by]
      if (value === null) continue
      const { off, shakes } = SOURCES[by]
      const weights = expected.state.map((_, k) => (k === HIGH || off.includes(k) ? 1 : 0))
      const tells = { weights, value, variance: squared(shakes(said)) }
      const surprise = surpriseOf(known, tells)
      const isOdd = squared(surprise.off) > squared(HEIGHT.odd) * surprise.spread
      doubted[by] = isOdd ? doubted[by] + 1 : 0
      const isDoubted = isOdd && doubted[by] <= HEIGHT.believedAfter[by]
      // the weather never turns that fast: it is a lift or stairs
      if (by === 'air' && isOdd && !isDoubted) expected.doubt.add(HIGH, HIGH, squared(surprise.off))
      known = told(known, tells, isDoubted ? HEIGHT.odd : Infinity)
    }
    kept.push({ expected, known, moved })
  }
  return lookedBack(kept).map((state) => state[HIGH] ?? 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The level comes from the map, or else from satellites, or else nobody knows it.
function startOf(all: HeightSaid[], { mapOff, steep, wanders }: Whole): Belief {
  const [air, satellites, map] = (['air', 'satellites', 'map'] as const).map(
    (by) => all.find((said) => said[by] !== null)?.[by] ?? null,
  )
  const high = map ?? satellites ?? air ?? 0
  const isLevel = typeof map === 'number' || typeof satellites === 'number'
  const { level } = BY_SATELLITES
  const spreads = [
    isLevel ? Math.hypot(level, mapOff) : 0,
    steep,
    ANY_M,
    wanders,
    typeof map === 'number' ? level : 0,
    mapOff,
  ]
  return { state: [high, 0, (air ?? high) - high, 0, 0, 0], doubt: Matrix.diagonal(spreads.map(squared)) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function movedOver(said: HeightSaid, last: HeightSaid): Matrix {
  const [seconds, metres] = [said.t - last.t, said.along - last.along]
  // after a break it is another way, and another piece of the map
  const isSame = said.isAfterBreak ? 0 : 1
  const slope = isSame * Math.exp(-metres / HEIGHT.steepFor)
  const wander = Math.exp(-seconds / BY_SATELLITES.wandersFor)
  const moved = Matrix.diagonal([1, slope, 1, wander, 1, isSame * Math.exp(-metres / BY_MAP.offFor)])
  moved.add(HIGH, SLOPE, isSame * HEIGHT.steepFor * (1 - slope))
  return moved
}

interface Step extends Whole {
  said: HeightSaid
  last: HeightSaid
  moved: Matrix
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A way goes up and down as ways do, and more is unknown the longer and the further it went since.
function expectedAfter(before: Belief, { said, last, moved, mapOff, steep, wanders }: Step): Belief {
  const [seconds, metres] = [said.t - last.t, said.along - last.along]
  const doubt = moved.around(before.doubt)
  addWay(doubt, said.isAfterBreak ? null : metres, steep)
  doubt.add(HIGH, HIGH, squared(HEIGHT.perSecond) * seconds)
  doubt.add(WEATHER, WEATHER, squared(BY_AIR.drifts) * seconds)
  doubt.add(WANDER, WANDER, squared(wanders) * (1 - Math.exp((-2 * seconds) / BY_SATELLITES.wandersFor)))
  doubt.add(MAP, MAP, squared(mapOff) * (1 - squared(moved.at(MAP, MAP))))
  return { state: moved.times(before.state), doubt }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What so many metres of a way as steep as this may have come to. Null over a break: nobody knows where it was spent.
function addWay(doubt: Matrix, metres: number | null, steep: number): void {
  const { steepFor, perMetre, overBreak } = HEIGHT
  const varies = squared(steep)
  if (metres === null) {
    doubt.add(HIGH, HIGH, squared(overBreak))
    doubt.add(SLOPE, SLOPE, varies)
    return
  }
  const [far, left] = [metres / steepFor, Math.exp(-metres / steepFor)]
  const both = varies * steepFor * squared(1 - left)
  doubt.add(
    HIGH,
    HIGH,
    varies * squared(steepFor) * (2 * far - 3 + 4 * left - squared(left)) + squared(perMetre) * metres,
  )
  doubt.add(HIGH, SLOPE, both)
  doubt.add(SLOPE, HIGH, both)
  doubt.add(SLOPE, SLOPE, varies * (1 - squared(left)))
}
