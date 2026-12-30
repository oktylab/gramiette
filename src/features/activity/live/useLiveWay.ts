import { useMemo } from 'react'
import type { ActivityKind, Track } from '@/domain/activity'
import { SECOND_MS } from '@/domain/days'
import type { Unsure } from '@/features/activity/map/way/WayDrawing'
import { NO_FIXES } from '@/page/recording/places'
import { useNow } from '@/page/recording/useNow'
import { useRecorded } from '@/page/recording/useRecorded'
import { type Live, liveWay } from '@/rules/activity/liveWay'
import { wayOf } from '@/rules/activity/wayOf'
import { unsureOf } from './unsureOf'
import type { Going } from './useGoing'
import { useRecorderClock } from './useRecorderClock'

interface LiveWay {
  live: Live
  /** what all of it would be saved as */
  kind: ActivityKind
  track: Track | null
  /** the newest part, from the last place that counts to the dot */
  unsure: Unsure | null
}

// What the places of the phone come to so far, read by the same rules as at the end.
export function useLiveWay(going: Going): LiveWay {
  const { isPaused, item } = going
  const { id, startedAt } = item
  const recorded = useRecorded(id)
  useRecorderClock(going, recorded)
  const now = useNow(!isPaused)
  const fixes = recorded.id === id ? recorded.fixes : NO_FIXES
  const way = useMemo(() => wayOf(fixes), [fixes])
  // paused, the strip stays as it was at the last place
  const at = isPaused ? (fixes.t.at(-1) ?? 0) : (now - Date.parse(startedAt)) / SECOND_MS
  return {
    live: useMemo(() => liveWay(fixes, way, at, isPaused), [fixes, way, at, isPaused]),
    kind: way.kind ?? 'walk',
    track: way.track,
    unsure: useMemo(() => (isPaused ? null : unsureOf(fixes, way.track)), [fixes, way, isPaused]),
  }
}
