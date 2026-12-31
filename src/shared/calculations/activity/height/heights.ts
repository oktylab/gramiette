import { BY_AIR, BY_MAP, BY_SATELLITES, HEIGHT, HEIGHT_STATE } from '@/shared/config/activity/height'
import {
  type Belief,
  type KeptBelief,
  lookedBack,
  surpriseOf,
  told,
} from '@/shared/calculations/activity/smooth/believing'
import { square } from '@/shared/utils/numbers'
import { Matrix } from '@/shared/calculations/activity/smooth/Matrix'
import { type Habits, habitsOf, mapOffOf } from './heightHabits'
import { grouped, type HeightSaid } from './heightSaid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Whole extends Habits {
  mapOff: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type By = 'air' | 'satellites' | 'map'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Source {
  off: number[]
  shakes: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Step extends Whole {
  said: HeightSaid
  last: HeightSaid
  moved: Matrix
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heightsOf(said: HeightSaid[]): (number | null)[] {
  const groups = grouped(said)
  const [first, last] = [groups.findIndex(isKnown), groups.findLastIndex(isKnown)]
  if (first < 0) return said.map(() => null)
  const mapOff = mapOffOf(groups) ?? BY_MAP.offAlone
  const heights = followed(groups, { mapOff, ...habitsOf(groups, mapOff) })
  heights.fill(heights[first] ?? 0, 0, first).fill(heights[last] ?? 0, last + 1)
  return between(said, groups, heights)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const isKnown = ({ air, satellites, map }: HeightSaid): boolean => air !== null || satellites !== null || map !== null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function between(said: HeightSaid[], groups: HeightSaid[], heights: number[]): number[] {
  let [k, isBegun] = [0, false]
  return said.map(({ t, isAfterBreak }) => {
    if (isAfterBreak && isBegun) k = groups.findIndex((group, i) => i > k && group.isAfterBreak)
    isBegun = true
    while ((groups[k + 1]?.t ?? Infinity) <= t && !groups[k + 1]?.isAfterBreak) k++
    const [from, to] = [groups[k], groups[k + 1]]
    const [low = 0, high = low] = [heights[k], heights[k + 1]]
    if (!from || !to || to.isAfterBreak || t <= from.t) return low
    return low + ((high - low) * (t - from.t)) / (to.t - from.t)
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function sourceOf(said: HeightSaid, by: By): Source {
  const { weather, wander, level, map } = HEIGHT_STATE
  const { shakes, perMetreOff } = BY_SATELLITES
  if (by === 'air') return { off: [weather], shakes: BY_AIR.shakes }
  if (by === 'satellites') return { off: [wander, level], shakes: shakes + perMetreOff * said.acc }
  return { off: [map], shakes: BY_MAP.shakes }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function followed(all: HeightSaid[], whole: Whole): number[] {
  const kept: KeptBelief[] = []
  const doubted = { air: 0, satellites: 0, map: 0 }
  for (const [i, said] of all.entries()) {
    const [before, last] = [kept[i - 1]?.known, all[i - 1]]
    const moved = last ? movedOver(said, last) : new Matrix(6)
    const expected = before && last ? expectedAfter(before, { ...whole, said, last, moved }) : startOf(all, whole)
    let known = expected
    for (const by of ['air', 'satellites', 'map'] as const) {
      const value = said[by]
      if (value === null) continue
      const { off, shakes } = sourceOf(said, by)
      const weights = expected.state.map((_, k) => (k === HEIGHT_STATE.high || off.includes(k) ? 1 : 0))
      const tells = { weights, value, variance: square(shakes) }
      const surprise = surpriseOf(known, tells)
      const isOdd = square(surprise.off) > square(HEIGHT.odd) * surprise.spread
      doubted[by] = isOdd ? doubted[by] + 1 : 0
      const isDoubted = isOdd && doubted[by] <= HEIGHT.believedAfter[by]
      if (by === 'air' && isOdd && !isDoubted)
        expected.doubt.add(HEIGHT_STATE.high, HEIGHT_STATE.high, square(surprise.off))
      known = told(known, tells, isDoubted ? HEIGHT.odd : Infinity)
    }
    kept.push({ expected, known, moved })
  }
  return lookedBack(kept).map((state) => state[HEIGHT_STATE.high] ?? 0)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
    BY_AIR.any,
    wanders,
    typeof map === 'number' ? level : 0,
    mapOff,
  ]
  return { state: [high, 0, (air ?? high) - high, 0, 0, 0], doubt: Matrix.diagonal(spreads.map(square)) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function movedOver(said: HeightSaid, last: HeightSaid): Matrix {
  const [seconds, metres] = [said.t - last.t, said.along - last.along]
  const isSame = said.isAfterBreak ? 0 : 1
  const slope = isSame * Math.exp(-metres / HEIGHT.steepFor)
  const wander = Math.exp(-seconds / BY_SATELLITES.wandersFor)
  const moved = Matrix.diagonal([1, slope, 1, wander, 1, isSame * Math.exp(-metres / BY_MAP.offFor)])
  moved.add(HEIGHT_STATE.high, HEIGHT_STATE.slope, isSame * HEIGHT.steepFor * (1 - slope))
  return moved
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function expectedAfter(before: Belief, { said, last, moved, mapOff, steep, wanders }: Step): Belief {
  const [seconds, metres] = [said.t - last.t, said.along - last.along]
  const { high, weather, wander, map } = HEIGHT_STATE
  const doubt = moved.around(before.doubt)
  addWay(doubt, said.isAfterBreak ? null : metres, steep)
  doubt.add(high, high, square(HEIGHT.perSecond) * seconds)
  doubt.add(weather, weather, square(BY_AIR.drifts) * seconds)
  doubt.add(wander, wander, square(wanders) * (1 - Math.exp((-2 * seconds) / BY_SATELLITES.wandersFor)))
  doubt.add(map, map, square(mapOff) * (1 - square(moved.at(map, map))))
  return { state: moved.times(before.state), doubt }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function addWay(doubt: Matrix, metres: number | null, steep: number): void {
  const { steepFor, perMetre, overBreak } = HEIGHT
  const { high, slope } = HEIGHT_STATE
  const varies = square(steep)
  if (metres === null) {
    doubt.add(high, high, square(overBreak))
    doubt.add(slope, slope, varies)
    return
  }
  const [far, left] = [metres / steepFor, Math.exp(-metres / steepFor)]
  const both = varies * steepFor * square(1 - left)
  doubt.add(high, high, varies * square(steepFor) * (2 * far - 3 + 4 * left - square(left)) + square(perMetre) * metres)
  doubt.add(high, slope, both)
  doubt.add(slope, high, both)
  doubt.add(slope, slope, varies * (1 - square(left)))
}
