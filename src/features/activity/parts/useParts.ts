import { useMemo } from 'react'
import type { Activity } from '@/contracts/activities'
import type { Correction, Fixes, Track } from '@/domain/activity'
import { fixesOfLine } from '@/rules/activity/fixesOfLine'
import { type Part, partsOf } from '@/rules/activity/partsOf'
import { wayOf } from '@/rules/activity/wayOf'

export interface SavedWay {
  fixes: Fixes
  track: Track
  /** for each place of the line, its number among those of the phone */
  at: number[]
  parts: Part[]
}

// The way as it was recorded, read by the same rules as while it was.
export function useParts(item: Pick<Activity, 'fixes' | 'track'> | null, corrections: Correction[]): SavedWay | null {
  const [recorded, line] = [item?.fixes ?? null, item?.track ?? null]
  return useMemo(() => {
    if (!line) return null
    const fixes = recorded ?? fixesOfLine(line)
    const read = (said: Correction[]): SavedWay | null => {
      const way = wayOf(fixes, said)
      return way.track && { fixes, track: way.track, at: way.at, parts: partsOf(fixes, way, said) }
    }
    // the last one may take all of it away: that is refused, and nothing changes meanwhile
    return read(corrections) ?? read(corrections.slice(0, -1))
  }, [recorded, line, corrections])
}
