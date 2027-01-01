import type { Track } from '@/shared/schemas/activity/activityTrack'
import { TRACK } from '@/shared/config/activity/activity'
import { hundredths } from '@/shared/utils/numbers'
import { metresAlong } from './line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function outlineOfTrack(track: Pick<Track, 'lat' | 'lon' | 'after'>): [number, number][] {
  const along = metresAlong(track)
  const total = along.at(-1) ?? 0
  if (!total) return []
  const count = TRACK.outlinePoints
  const picked = Array.from({ length: count }, (_, k) =>
    along.findIndex((at) => at >= (total * k) / (count - 1) - 0.001),
  )
  const north = picked.map((i) => track.lat[i] ?? 0)
  const narrow = Math.cos(((north[0] ?? 0) * Math.PI) / 180)
  const east = picked.map((i) => (track.lon[i] ?? 0) * narrow)
  const [top, left] = [Math.max(...north), Math.min(...east)]
  const [high, wide] = [top - Math.min(...north), Math.max(...east) - left]
  const size = Math.max(high, wide)
  if (!size) return []
  return picked.map((_, k) => [
    hundredths(((east[k] ?? 0) - left + (size - wide) / 2) / size),
    hundredths((top - (north[k] ?? 0) + (size - high) / 2) / size),
  ])
}
