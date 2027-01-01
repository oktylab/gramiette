import type { Correction, Fixes } from '@/shared/schemas/activity/activityTrack'
import { tenths } from '@/shared/utils/numbers'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function momentsOf({ t }: Pick<Fixes, 't'>, corrections: Correction[]): number[] {
  let moments = t
  for (const correction of corrections) {
    if (correction.is !== 'took') continue
    const { from, to, seconds, moves } = correction
    const [began = 0, ended = 0] = [moments[from], moments[to]]
    const times = ended > began ? seconds / (ended - began) : 1
    const by = seconds - (ended - began) * times
    const [start, rest] = moves === 'after' ? [began, began + seconds - ended] : [ended - seconds, 0]
    moments = moments.map((moment, i) => {
      if (i < from) return moment + start - began
      if (i > to) return moment + rest
      return start + (moment - began) * times + (by * (i - from)) / Math.max(1, to - from)
    })
  }
  return moments
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function onClock(seconds: number[], from: number[], to: number[]): number[] {
  if (from === to) return seconds
  let next = 1
  return seconds.map((second) => {
    while (next < from.length - 1 && (from[next] ?? 0) < second) next++
    const [a = 0, b = 0, x = 0, y = 0] = [from[next - 1], from[next], to[next - 1], to[next]]
    const share = b > a ? Math.max(0, (second - a) / (b - a)) : 1
    return tenths(x + share * (y - x))
  })
}
