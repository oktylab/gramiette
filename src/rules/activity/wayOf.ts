import { FASTEST_KMH } from '@/config/activity'
import type { ActivityKind, Correction, Fixes, Track } from '@/domain/activity'
import { fastestOnFoot, kindOf } from './kindOf'
import { momentsOf, onClock } from './momentsOf'
import { readPlaces, type Reading } from './trackOf'

export interface Way extends Omit<Reading, 'track'> {
  /** null while it cannot be told yet */
  kind: ActivityKind | null
  /** null until somebody has moved */
  track: Track | null
}

// What the places of the phone come to, with what the person said over them: first read as the fastest there is, which tells
// what it was, and then with the fastest that was possible then.
export function wayOf(fixes: Fixes, corrections: Correction[] = []): Way {
  const widest = readPlaces(fixes, FASTEST_KMH.bike, corrections)
  const kind = kindOf(widest.track)
  const { track, at, jumps } = kind === 'bike' ? widest : readPlaces(fixes, fastestOnFoot(widest.track), corrections)
  if (track.t.length < 2) return { kind, track: null, at, jumps }
  const t = onClock(track.t, fixes.t, momentsOf(fixes, corrections))
  return { kind, track: { ...track, t }, at, jumps }
}
