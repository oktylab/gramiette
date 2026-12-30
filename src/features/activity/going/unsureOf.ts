import type { Fixes, Track } from '@/domain/activity'
import type { Passed } from '@/features/activity/map/way/passed'
import type { Unsure } from '@/features/activity/map/way/drawHere'
import type { Place } from '@/rules/activity/distance'
import { surePlaces } from '@/rules/activity/trackOf'
import type { Way } from '@/rules/activity/wayOf'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// While the phone finds out where it is, every place it says since the last sure one; after that only `tail`, the end of the
// line, which the dot is on.
export function unsureOf(fixes: Fixes, { track }: Pick<Way, 'track'>, tail: Passed[]): Unsure {
  const isSure = surePlaces(fixes)
  if (isSure.at(-1)) return { isSettling: false, places: [], doubts: [], tail }
  // before the first step that counts, the line begins at the first sure place
  const last = track ? placeAt(track, track.t.length - 1) : placeAt(fixes, isSure.indexOf(true))
  const since = track?.t.at(-1) ?? -1
  const loose = fixes.t.flatMap((t, i) => (t > since ? (placeAt(fixes, i) ?? []) : []))
  const doubts = fixes.t.flatMap((t, i) => (t > since ? (fixes.acc[i] ?? 0) : []))
  return { isSettling: true, places: last ? [last, ...loose] : loose, doubts: last ? [0, ...doubts] : doubts, tail: [] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const placeAt = (line: Pick<Track, 'lat' | 'lon'> | null, i: number): Place | null => {
  const [lat, lon] = [line?.lat[i], line?.lon[i]]
  return lat === undefined || lon === undefined ? null : { lat, lon }
}
