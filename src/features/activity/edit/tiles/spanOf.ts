import { FASTEST_KMH } from '@/config/activity'
import type { ActivityKind } from '@/domain/activity'
import { DAY_MINUTES } from '@/rules/days/clock'
import type { Side } from './saidOn'

const MINUTE = 60
const KMH = 3.6
// Minutes an end can be moved away at once.
const MOST = 720

export interface Span {
  from: number
  to: number
}

interface Long {
  seconds: number
  metres: number
  kind: ActivityKind
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// By how many minutes one end of a part can be moved: out by half a day, and in until nobody could have been so fast.
export function shiftsOf(side: Side, { seconds, metres, kind }: Long): Span {
  const least = Math.max(MINUTE, (metres * KMH) / FASTEST_KMH[kind])
  const shorter = Math.max(0, Math.floor((seconds - least) / MINUTE))
  return side === 'to' ? { from: -shorter, to: MOST } : { from: -MOST, to: shorter }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same as minutes from midnight, on to the next day where the span goes over it.
export function spanOf(minute: number, { from, to }: Span): Span {
  const day = minute + from < 0 ? DAY_MINUTES : 0
  return { from: minute + from + day, to: minute + to + day }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// By how many minutes an end moves, when the clock said one minute and somebody chose another.
export function shiftTo(minute: number, chosen: number, { from }: Span): number {
  const over = (chosen - minute - from) % DAY_MINUTES
  return from + (over < 0 ? over + DAY_MINUTES : over)
}
