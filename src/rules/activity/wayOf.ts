import type { ActivityKind, Fixes, Track } from '@/domain/activity'
import { kindOf } from './kindOf'
import { trackOf } from './trackOf'

export interface Way {
  /** null while it cannot be told yet */
  kind: ActivityKind | null
  /** null until somebody has moved */
  track: Track | null
}

// What the places of the phone come to: first read as the fastest there is, which tells what it was, and then as that.
export function wayOf(fixes: Fixes): Way {
  const widest = trackOf(fixes, 'cycle')
  const kind = kindOf(widest)
  const track = kind === 'cycle' ? widest : trackOf(fixes, kind ?? 'walk')
  return { kind, track: track.t.length > 1 ? track : null }
}
