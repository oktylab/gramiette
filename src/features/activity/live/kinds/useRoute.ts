import { useMemo } from 'react'
import { isRoute, type Track } from '@/domain/activity'
import type { Unsure } from '@/features/activity/map/way/WayDrawing'
import { useRecorded } from '@/page/recording/useRecorded'
import { measureTrack } from '@/rules/activity/measureTrack'
import { trackOf } from '@/rules/activity/trackOf'
import type { Going } from '@/features/activity/live/useGoing'
import { useRecorderClock } from './useRecorderClock'
import { unsureOf } from './unsureOf'
import { NOTHING } from './useRoute.const'

interface Route {
  track: Track | null
  /** the newest part, from the last place that counts to the dot */
  unsure: Unsure | null
  metres: number
  climb: number | null
  /** without standing still */
  movingSeconds: number
  /** no place will come: only the time counts */
  isOff: boolean
}

// What the places of the phone come to so far, read by the same rules as at the end.
export function useRoute(going: Going): Route {
  const { id, kind } = going.item
  const recorded = useRecorded(id)
  useRecorderClock(going, recorded)
  const fixes = recorded.id === id ? recorded.fixes : null
  const track = useMemo(() => (fixes && isRoute(kind) ? trackOf(fixes, kind) : null), [fixes, kind])
  const { metres, climb, seconds } = useMemo(() => (track ? measureTrack(track) : NOTHING), [track])
  const unsure = useMemo(
    () => (fixes && !going.isPaused ? unsureOf(fixes, track) : null),
    [fixes, track, going.isPaused],
  )
  return { track, unsure, metres, climb, movingSeconds: seconds, isOff: recorded.isOff }
}
