import { metresBetween } from '@/shared/calculations/activity/line/line'
import type { Place } from './places'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function timed(piece: Place[]): Place[] {
  const along: number[] = []
  for (const [i, place] of piece.entries())
    along.push((along[i - 1] ?? 0) + metresBetween(piece[i - 1] ?? place, place))
  return piece.map((place, i) => {
    if (!place.isDrawn) return place
    const first = piece.findLastIndex((one, k) => k < i && !one.isDrawn)
    const next = piece.findIndex((one, k) => k > i && !one.isDrawn)
    const [before, after] = [piece[first], piece[next]]
    const [from = 0, at = 0, to = 0] = [along[first], along[i], along[next]]
    if (!before || !after || to <= from) return place
    return { ...place, t: before.t + ((at - from) / (to - from)) * (after.t - before.t) }
  })
}
