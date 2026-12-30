import { BY_AIR, BY_MAP, BY_SATELLITES, HEIGHT } from '@/config/height'
import { type Belief, type Kept, lookedBack, squared, surpriseOf, told } from '@/rules/activity/smooth/believing'
import { Matrix } from '@/rules/activity/smooth/Matrix'
import { type Habits, habitsOf, mapOffOf } from './habitsOf'
import { grouped, type HeightSaid } from './heightSaid'

const [HIGH, SLOPE, WEATHER, WANDER, LEVEL, MAP] = [0, 1, 2, 3, 4, 5]

const ANY_M = 300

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

interface Whole extends Habits {
  mapOff: number
}

interface Source {
  off: number[]
  shakes: (said: HeightSaid) => number
}

interface Step extends Whole {
  said: HeightSaid
  last: HeightSaid
  moved: Matrix
}

const SOURCES: Record<'air' | 'satellites' | 'map', Source> = {
  air: { off: [WEATHER], shakes: () => BY_AIR.shakes },
  satellites: { off: [WANDER, LEVEL], shakes: ({ acc }) => BY_SATELLITES.shakes + BY_SATELLITES.perMetreOff * acc },
  map: { off: [MAP], shakes: () => BY_MAP.shakes },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function followed(all: HeightSaid[], whole: Whole): number[] {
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
      if (by === 'air' && isOdd && !isDoubted) expected.doubt.add(HIGH, HIGH, squared(surprise.off))
      known = told(known, tells, isDoubted ? HEIGHT.odd : Infinity)
    }
    kept.push({ expected, known, moved })
  }
  return lookedBack(kept).map((state) => state[HIGH] ?? 0)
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
  const isSame = said.isAfterBreak ? 0 : 1
  const slope = isSame * Math.exp(-metres / HEIGHT.steepFor)
  const wander = Math.exp(-seconds / BY_SATELLITES.wandersFor)
  const moved = Matrix.diagonal([1, slope, 1, wander, 1, isSame * Math.exp(-metres / BY_MAP.offFor)])
  moved.add(HIGH, SLOPE, isSame * HEIGHT.steepFor * (1 - slope))
  return moved
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
