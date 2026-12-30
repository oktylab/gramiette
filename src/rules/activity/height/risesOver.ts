import type { HeightSaid } from './HeightSaid'

export interface Rise extends Pick<HeightSaid, 'air' | 'satellites' | 'map'> {
  seconds: number
}

// By how much each of them says that it went up from every place to the one so many metres further on.
export function risesOver(groups: HeightSaid[], metres: number): Rise[] {
  const rises: Rise[] = []
  let k = 0
  for (const from of groups) {
    while (k < groups.length && (groups[k]?.along ?? 0) - from.along < metres) k++
    const to = groups[k]
    if (!to) break
    rises.push({
      seconds: to.t - from.t,
      air: apart(from.air, to.air),
      satellites: apart(from.satellites, to.satellites),
      map: apart(from.map, to.map),
    })
  }
  return rises
}

const apart = (from: number | null, to: number | null): number | null =>
  from === null || to === null ? null : to - from
