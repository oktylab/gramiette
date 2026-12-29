import type { Track } from '@/domain/activity'
import { metresBetween, type Place } from '@/rules/activity/distance'

type Line = Pick<Track, 'lat' | 'lon' | 'after'>

export interface Stretch {
  from: number
  /** included, as `from` is */
  to: number
}

export interface WayLine {
  places: Place[]
  /** over a break: how somebody got from one end to the other is not known */
  isGap: boolean
}

// More points than this are not seen on a phone, and are worked out anew for every picture of a moving map.
const MOST_PLACES = 1500
const LEAST_APART_M = 3

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way as lines, one for each piece between two breaks and one over each break.
export function wayLines(line: Line, { from, to }: Stretch): WayLine[] {
  const starts = [from, ...line.after.filter((i) => i > from && i <= to)]
  const pieces = starts.map((start, i) => ({ start, end: (starts[i + 1] ?? to + 1) - 1 }))
  const gaps = starts.slice(1).map((start) => ({ start: start - 1, end: start }))
  const placesOf = ({ start, end }: { start: number; end: number }): Place[] =>
    line.lat.slice(start, end + 1).map((lat, i) => ({ lat, lon: line.lon[start + i] ?? 0 }))
  return [
    ...pieces.filter(({ start, end }) => end > start).map((piece) => ({ places: placesOf(piece), isGap: false })),
    ...gaps.map((gap) => ({ places: placesOf(gap), isGap: true })),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same way with fewer places. Both ends of each line stay.
export function thinned(lines: WayLine[]): WayLine[] {
  const metres = lines.reduce((all, { places }) => all + lengthOf(places), 0)
  const apart = Math.max(LEAST_APART_M, metres / MOST_PLACES)
  return lines.map(({ places, isGap }) => {
    const kept: Place[] = []
    for (const [i, place] of places.entries()) {
      const before = kept.at(-1)
      if (!before || i === places.length - 1 || metresBetween(before, place) >= apart) kept.push(place)
    }
    return { places: kept, isGap }
  })
}

const lengthOf = (places: Place[]): number =>
  places.reduce((all, place, i) => all + (i ? metresBetween(places[i - 1] ?? place, place) : 0), 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// West, south, east, north; null for a line without a place.
export function boundsOf({ lat, lon }: Pick<Line, 'lat' | 'lon'>): [number, number, number, number] | null {
  if (!lat.length) return null
  const bounds: [number, number, number, number] = [180, 90, -180, -90]
  for (const [i, north] of lat.entries()) {
    const east = lon[i] ?? 0
    bounds[0] = Math.min(bounds[0], east)
    bounds[1] = Math.min(bounds[1], north)
    bounds[2] = Math.max(bounds[2], east)
    bounds[3] = Math.max(bounds[3], north)
  }
  return bounds
}
