import { BY_AIR, BY_MAP, BY_SATELLITES, HEIGHT, HEIGHT_UNKNOWNS } from '@/shared/config/activity/height'
import type { EquationChange, EquationStart } from '@/shared/calculations/activity/equations/Equations'
import { followed } from '@/shared/calculations/activity/equations/followed'
import { GroundSource } from '@/shared/calculations/activity/sources/GroundSource'
import type { HeightHabits, HeightUnknown } from '@/shared/calculations/activity/sources/heightSource'
import { PressureSource } from '@/shared/calculations/activity/sources/PressureSource'
import { SatelliteHeightsSource } from '@/shared/calculations/activity/sources/SatelliteHeightsSource'
import { square } from '@/shared/utils/numbers'
import { habitsOf, mapOffOf } from './heightHabits'
import { grouped, type HeightSaid } from './heightSaid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function heightsOf(said: HeightSaid[]): (number | null)[] {
  const groups = grouped(said)
  const [first, last] = [groups.findIndex(isKnown), groups.findLastIndex(isKnown)]
  if (first < 0) return said.map(() => null)
  const mapOff = mapOffOf(groups) ?? BY_MAP.offAlone
  const habits = { mapOff, ...habitsOf(groups, mapOff) }
  const found = followed<HeightUnknown, HeightSaid>(groups, HEIGHT_UNKNOWNS, {
    starts: () => starts(groups, habits),
    gone,
    moves: (one, last) => moves(one, last, habits.steep),
    sources: [new PressureSource(), new SatelliteHeightsSource(habits.wanders), new GroundSource(habits.mapOff)],
  })
  const heights = found.map((of) => of('high'))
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
function starts(all: HeightSaid[], { mapOff, steep }: HeightHabits): Partial<Record<HeightUnknown, EquationStart>> {
  const [air, satellites, map] = (['air', 'satellites', 'map'] as const).map(
    (by) => all.find((said) => said[by] !== null)?.[by] ?? null,
  )
  const high = map ?? satellites ?? air ?? 0
  const isLevel = typeof map === 'number' || typeof satellites === 'number'
  const { level } = BY_SATELLITES
  return {
    high: { is: high, off: isLevel ? Math.hypot(level, mapOff) : 0 },
    slope: { is: 0, off: steep },
    weather: { is: (air ?? high) - high, off: BY_AIR.any },
    level: { is: 0, off: typeof map === 'number' ? level : 0 },
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function gone(said: HeightSaid, last: HeightSaid): { seconds: number; metres: number } {
  return { seconds: said.t - last.t, metres: said.isAfterBreak ? Infinity : said.along - last.along }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function moves(said: HeightSaid, last: HeightSaid, steep: number): EquationChange<HeightUnknown> {
  const { steepFor, perMetre, perSecond, overBreak } = HEIGHT
  const { seconds, metres } = gone(said, last)
  const varies = square(steep)
  const byTime = ['high', 'high', square(perSecond) * seconds] as const
  if (said.isAfterBreak)
    return {
      becomes: [['slope', 'slope', 0]],
      grows: [byTime, ['high', 'high', square(overBreak)], ['slope', 'slope', varies]],
    }
  const [far, left] = [metres / steepFor, Math.exp(-metres / steepFor)]
  const climbed = varies * square(steepFor) * (2 * far - 3 + 4 * left - square(left)) + square(perMetre) * metres
  return {
    becomes: [
      ['slope', 'slope', left],
      ['high', 'slope', steepFor * (1 - left)],
    ],
    grows: [
      byTime,
      ['high', 'high', climbed],
      ['high', 'slope', varies * steepFor * square(1 - left)],
      ['slope', 'slope', varies * (1 - square(left))],
    ],
  }
}
