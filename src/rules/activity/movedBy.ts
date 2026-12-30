import type { Correction, Fixes } from '@/domain/activity'
import { endsOf } from './endsOf'
import { momentsOf } from './momentsOf'
import { saidOf } from './saidOf'
import type { Way } from './wayOf'

// By how many seconds the way starts and ends later than the clock of the phone did, which stopped at `finish`. It starts and
// ends with the clock, not with its first and its last step, but where the person cut it off or added to it.
export function movedBy(
  fixes: Fixes,
  { track }: Pick<Way, 'track'>,
  { corrections, finish }: { corrections: Correction[]; finish: number },
): { start: number; end: number } {
  if (!track || !corrections.length) return { start: 0, end: 0 }
  const { t, room = 0 } = fixes
  const said = saidOf(fixes, corrections)
  const moments = momentsOf(fixes, corrections)
  const [first, last] = endsOf(fixes, said)
  const [own, ownLast] = [room, t.length - room - 1]
  const byClock = (i: number): number => (moments[i] ?? 0) - (t[i] ?? 0)
  const startOf = (): number => {
    if (first < own) return moments[first] ?? 0
    return said.is[own] === 'break' ? (track.t[0] ?? 0) : byClock(own)
  }
  const endOf = (): number => {
    if (last > ownLast) return (moments[last] ?? 0) - finish
    return said.is[ownLast] === 'break' ? (track.t.at(-1) ?? 0) - finish : byClock(ownLast)
  }
  // no moment of the way comes before its start
  return { start: Math.floor(startOf()), end: Math.round(endOf()) }
}
