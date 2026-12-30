import { HEIGHT } from '@/config/height'
import { mean, median } from '@/domain/numbers'
import type { HeightSaid } from './HeightSaid'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A few metres or a few seconds as one, and never over a break: a height does not change from one second to the next, and one
// number that is far off says nothing beside the others.
export function grouped(said: HeightSaid[]): HeightSaid[] {
  const groups: HeightSaid[][] = []
  for (const one of said) {
    const group = groups.at(-1) ?? []
    const [first] = group
    const isNew =
      !first || one.isAfterBreak || one.along - first.along >= HEIGHT.metres || one.t - first.t >= HEIGHT.seconds
    if (isNew) groups.push([one])
    else group.push(one)
  }
  return groups.map((group) => ({
    i: group[0]?.i ?? 0,
    t: mean(group.map(({ t }) => t)),
    along: mean(group.map(({ along }) => along)),
    acc: mean(group.map(({ acc }) => acc)),
    air: middleOf(group.map(({ air }) => air)),
    satellites: middleOf(group.map(({ satellites }) => satellites)),
    map: middleOf(group.map(({ map }) => map)),
    isAfterBreak: !!group[0]?.isAfterBreak,
  }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function middleOf(heights: (number | null)[]): number | null {
  const known = heights.filter((height) => height !== null)
  return known.length ? median(known) : null
}
