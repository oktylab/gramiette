import { useMemo } from 'react'
import type { Activity } from '@/contracts/activities'
import type { ActivityKind, Correction, Fixes, Track } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import type { Place } from '@/rules/activity/distance'
import { fixesOfLine } from '@/rules/activity/fixesOfLine'
import { momentsOf } from '@/rules/activity/momentsOf'
import { type Part, partsOf } from '@/rules/activity/partsOf'
import { rawOf } from '@/rules/activity/rawOf'
import { wayOf } from '@/rules/activity/wayOf'
import { withRoom } from '@/rules/activity/withRoom'

export interface SavedWay {
  kind: ActivityKind
  /** when the phone began, in milliseconds: every time of the way counts from there */
  recordedAt: number
  /** with room at both ends for what the phone never recorded */
  fixes: Fixes
  /** for each place of the phone, when somebody was there */
  moments: number[]
  track: Track
  /** for each place of the line, its number among those of the phone */
  at: number[]
  parts: Part[]
  /** where the phone said it was, each time */
  raw: Place[]
}

// The way as it was recorded, read by the same rules as while it was.
export function useParts(item: Activity | null, corrections: Correction[]): SavedWay | null {
  const [recorded, line] = [item?.fixes ?? null, item?.track ?? null]
  const recordedAt = item ? Date.parse(item.startedAt) - item.startMoved * SECOND_MS : 0
  const read = useMemo(() => {
    if (!line) return null
    const readAs = (said: Correction[]): Omit<SavedWay, 'kind' | 'recordedAt'> | null => {
      const fixes = withRoom(recorded ?? fixesOfLine(line), said)
      const { track, at, jumps } = wayOf(fixes, said)
      if (!track) return null
      const parts = partsOf(fixes, { track, at, jumps }, said)
      return { fixes, moments: momentsOf(fixes, said), track, at, parts, raw: rawOf(fixes) }
    }
    // the last one may take all of it away: that is refused, and nothing changes meanwhile
    return readAs(corrections) ?? readAs(corrections.slice(0, -1))
  }, [recorded, line, corrections])
  const kind = item?.kind ?? 'foot'
  return useMemo(() => read && { ...read, kind, recordedAt }, [read, kind, recordedAt])
}
