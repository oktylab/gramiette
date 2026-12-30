import type { Fixes, Track } from '@/domain/activity'
import type { Unsure } from '@/features/activity/map/way/drawHere'
import type { Place } from '@/rules/activity/distance'
import { surePlaces } from '@/rules/activity/trackOf'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// While the phone finds out where it is, every place it says since the last sure one; after that only the end of the line, so
// that the dot never runs ahead of its way.
export function unsureOf(fixes: Fixes, track: Track | null): Unsure {
  const isSure = surePlaces(fixes)
  const isSettling = !isSure.at(-1)
  // before the first step that counts, the line begins at the first sure place
  const last = track ? placeAt(track, track.t.length - 1) : placeAt(fixes, isSure.indexOf(true))
  if (!isSettling) return { isSettling, places: last ? [last] : [], doubts: [] }
  const since = track?.t.at(-1) ?? -1
  const loose = fixes.t.flatMap((t, i) => (t > since ? (placeAt(fixes, i) ?? []) : []))
  const doubts = fixes.t.flatMap((t, i) => (t > since ? (fixes.acc[i] ?? 0) : []))
  return { isSettling, places: last ? [last, ...loose] : loose, doubts: last ? [0, ...doubts] : doubts }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const placeAt = (line: Pick<Track, 'lat' | 'lon'> | null, i: number): Place | null => {
  const [lat, lon] = [line?.lat[i], line?.lon[i]]
  return lat === undefined || lon === undefined ? null : { lat, lon }
}
