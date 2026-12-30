import type { Fixes } from '@/domain/activity'
import type { Place } from './distance'

// Where the phone said it was, each time, whatever the line made of it. Nothing where only the line was kept, and without the
// room at both ends that the person filled.
export function rawOf({ lat, lon, line, room = 0 }: Fixes): Place[] {
  if (line) return []
  return lat.slice(room, lat.length - room).map((north, i) => ({ lat: north, lon: lon[room + i] ?? 0 }))
}
