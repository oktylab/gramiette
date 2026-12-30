import type { ActivityKind, Correction, Fixes, Track } from '@/domain/activity'
import { kindOf } from './kindOf'
import { readPlaces, type Reading } from './trackOf'

export interface Way extends Omit<Reading, 'track'> {
  /** null while it cannot be told yet */
  kind: ActivityKind | null
  /** null until somebody has moved */
  track: Track | null
}

// What the places of the phone come to, with what the person said over them: first read as the fastest there is, which tells
// what it was, and then as that.
export function wayOf(fixes: Fixes, corrections: Correction[] = []): Way {
  const widest = readPlaces(fixes, 'cycle', corrections)
  const kind = kindOf(widest.track)
  const { track, at, jumps } = kind === 'cycle' ? widest : readPlaces(fixes, kind ?? 'walk', corrections)
  return { kind, track: track.t.length > 1 ? track : null, at, jumps }
}
