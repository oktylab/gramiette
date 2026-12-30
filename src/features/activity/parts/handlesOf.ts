import type { Handles } from '@/features/activity/map/way/points/pointHandles'
import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { SavedWay } from './useParts'

// What the phone said in a stretch, and the points the line has there.
export function handlesOf({ fixes, track, at }: SavedWay, { from, to }: Stretch, chosen: number | null): Handles {
  const { lat, lon } = fixes
  return {
    recorded: lat.slice(from, to + 1).map((north, i) => ({ lat: north, lon: lon[from + i] ?? 0 })),
    points: at.flatMap((id, i) =>
      id >= from && id <= to ? [{ id, place: { lat: track.lat[i] ?? 0, lon: track.lon[i] ?? 0 } }] : [],
    ),
    chosen,
  }
}
