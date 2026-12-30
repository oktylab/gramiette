import { metresBetween, type Place } from './distance'

interface Timed extends Place {
  /** seconds since the start */
  t: number
  isDrawn: boolean
}

// Along what was drawn somebody went all the time at one speed, from the last measured place to the next one.
export function timed<Fix extends Timed>(piece: Fix[]): Fix[] {
  const along: number[] = []
  for (const [i, fix] of piece.entries()) along.push((along[i - 1] ?? 0) + metresBetween(piece[i - 1] ?? fix, fix))
  return piece.map((fix, i) => {
    if (!fix.isDrawn) return fix
    const first = piece.findLastIndex((one, k) => k < i && !one.isDrawn)
    const next = piece.findIndex((one, k) => k > i && !one.isDrawn)
    const [before, after] = [piece[first], piece[next]]
    const [from = 0, at = 0, to = 0] = [along[first], along[i], along[next]]
    if (!before || !after || to <= from) return fix
    return { ...fix, t: before.t + ((at - from) / (to - from)) * (after.t - before.t) }
  })
}
