import { useMemo } from 'react'
import { TRACK } from '@/config/activity'
import { isRoute, type Track } from '@/domain/activity'
import { useRecorded } from '@/page/recording/useRecorded'
import type { Place } from '@/rules/activity/distance'
import { measureTrack } from '@/rules/activity/measureTrack'
import { trackOf } from '@/rules/activity/trackOf'
import type { Going } from './useGoing'
import { useRecorderClock } from './useRecorderClock'

interface Route {
  track: Track | null
  /** the newest place, however sure the phone is of it */
  here: Place | null
  metres: number
  climb: number | null
  /** without standing still */
  movingSeconds: number
  state: 'off' | 'searching' | 'standing' | 'moving'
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
  const here = fixes && lastPlace(fixes)
  const stoodFor = (fixes?.t.at(-1) ?? 0) - (track?.t.at(-1) ?? 0)
  const isStanding = metres > 0 && stoodFor > TRACK.standsAfter
  const moves = isStanding ? 'standing' : 'moving'
  const seen = here ? moves : 'searching'
  return { track, here, metres, climb, movingSeconds: seconds, state: recorded.isOff ? 'off' : seen }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function lastPlace({ lat, lon }: Pick<Track, 'lat' | 'lon'>): Place | null {
  const [north, east] = [lat.at(-1), lon.at(-1)]
  return north === undefined || east === undefined ? null : { lat: north, lon: east }
}
