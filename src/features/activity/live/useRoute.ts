import { useMemo } from 'react'
import { type Fixes, isRoute, type Track } from '@/domain/activity'
import type { Unsure } from '@/features/activity/map/WayDrawing'
import { useRecorded } from '@/page/recording/useRecorded'
import type { Place } from '@/rules/activity/distance'
import { measureTrack } from '@/rules/activity/measureTrack'
import { surePlaces, trackOf } from '@/rules/activity/trackOf'
import type { Going } from './useGoing'
import { useRecorderClock } from './useRecorderClock'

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

const NOTHING = { metres: 0, climb: null, seconds: 0 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// While the phone finds out where it is, every place it says since the last sure one; after that only the end of the line, so
// that the dot never runs ahead of its way.
function unsureOf(fixes: Fixes, track: Track | null): Unsure {
  const isSure = surePlaces(fixes)
  const isSettling = !isSure.at(-1)
  // before the first step that counts, the line begins at the first sure place
  const last = track ? placeAt(track, track.t.length - 1) : placeAt(fixes, isSure.indexOf(true))
  if (!isSettling) return { isSettling, places: last ? [last] : [] }
  const since = track?.t.at(-1) ?? -1
  const loose = fixes.t.flatMap((t, i) => (t > since ? (placeAt(fixes, i) ?? []) : []))
  return { isSettling, places: last ? [last, ...loose] : loose }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const placeAt = (line: Pick<Track, 'lat' | 'lon'> | null, i: number): Place | null => {
  const [lat, lon] = [line?.lat[i], line?.lon[i]]
  return lat === undefined || lon === undefined ? null : { lat, lon }
}
