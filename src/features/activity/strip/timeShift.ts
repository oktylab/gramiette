import { KMH } from '@/domain/units'
import { FASTEST_KMH } from '@/config/activity'
import type { ActivityKind } from '@/domain/activity'
import { DAY_MINUTES } from '@/domain/clock'
import type { Side } from '@/features/activity/tiles/tiles'

const MINUTE = 60

const MOST = 720

interface Span {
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
export function shiftsOf(side: Side, { seconds, metres, kind }: Long): Span {
  const least = Math.max(MINUTE, (metres * KMH) / FASTEST_KMH[kind])
  const shorter = Math.max(0, Math.floor((seconds - least) / MINUTE))
  return side === 'to' ? { from: -shorter, to: MOST } : { from: -MOST, to: shorter }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function spanOf(minute: number, { from, to }: Span): Span {
  const day = minute + from < 0 ? DAY_MINUTES : 0
  return { from: minute + from + day, to: minute + to + day }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function shiftTo(minute: number, chosen: number, { from }: Span): number {
  const over = (chosen - minute - from) % DAY_MINUTES
  return from + (over < 0 ? over + DAY_MINUTES : over)
}
