import { FASTEST_KMH } from '@/config/activity'
import type { ActivityKind, Correction, Fixes, Track } from '@/domain/activity'
import { fastestOnFoot, kindOf } from './kindOf'
import { momentsOf, onClock } from './momentsOf'
import type { HeldLine } from './smooth/HeldLine'
import { readPlaces, type Reading } from './trackOf'

export interface Way extends Omit<Reading, 'track' | 'fastest'> {
  /** null while it cannot be told yet */
  kind: ActivityKind | null
  /** null until somebody has moved */
  track: Track | null
}

const KMH = 3.6

// What the places of the phone come to, with what the person said over them: first read as the fastest there is, which tells
// what it was, and then with the fastest that was possible then. With `held` the line goes on from what is drawn already.
export function wayOf(fixes: Fixes, corrections: Correction[] = [], held: HeldLine | null = null): Way {
  const widest = readPlaces(fixes, FASTEST_KMH.bike, corrections, held)
  const kind = kindOf(widest.track)
  const onFoot = fastestOnFoot(widest.track)
  const isRead = kind === 'bike' || (!widest.jumps.length && widest.fastest * KMH <= onFoot)
  const { track, at, jumps, isStanding } = isRead ? widest : readPlaces(fixes, onFoot, corrections, held)
  held?.keep(fixes.t.at(-1) ?? 0)
  if (track.t.length < 2) return { kind, track: null, at, jumps, isStanding }
  return {
    kind,
    track: { ...track, t: onClock(track.t, fixes.t, momentsOf(fixes, corrections)) },
    at,
    jumps,
    isStanding,
  }
}
