import { BY_MAP } from '@/config/height'
import { followed } from './followed'
import { grouped } from './grouped'
import { habitsOf } from './habitsOf'
import type { HeightSaid } from './HeightSaid'
import { mapOffOf } from './mapOffOf'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How high somebody was at each place, in metres above the sea, by all who say something about it. Any of them can be missing,
// for a while or all along; null when nobody ever said anything.
export function heightsOf(said: HeightSaid[]): (number | null)[] {
  const groups = grouped(said)
  const [first, last] = [groups.findIndex(isKnown), groups.findLastIndex(isKnown)]
  if (first < 0) return said.map(() => null)
  const mapOff = mapOffOf(groups) ?? BY_MAP.offAlone
  const heights = followed(groups, { mapOff, ...habitsOf(groups, mapOff) })
  // nobody knows how it went on before and after
  heights.fill(heights[first] ?? 0, 0, first).fill(heights[last] ?? 0, last + 1)
  return between(said, groups, heights)
}

const isKnown = ({ air, satellites, map }: HeightSaid): boolean => air !== null || satellites !== null || map !== null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Straight from the middle of one group to the middle of the next, and level at both ends of a piece.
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
