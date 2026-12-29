import { TRACK } from '@/config/activity'
import type { Track } from '@/domain/activity'
import { hundredths } from '@/domain/numbers'
import { metresAlong } from './distance'

// The way as a small drawing: a few points at the same distance from each other, in a square from 0 to 1, north up.
export function outline(track: Pick<Track, 'lat' | 'lon' | 'after'>): [number, number][] {
  const along = metresAlong(track)
  const total = along.at(-1) ?? 0
  if (!total) return []
  const count = TRACK.outlinePoints
  const picked = Array.from({ length: count }, (_, k) =>
    along.findIndex((at) => at >= (total * k) / (count - 1) - 0.001),
  )
  const north = picked.map((i) => track.lat[i] ?? 0)
  // away from the equator a degree to the east is shorter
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
