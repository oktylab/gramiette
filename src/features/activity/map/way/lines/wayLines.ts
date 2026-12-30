import type { Track } from '@/domain/activity'
import { metresBetween, type Place } from '@/rules/activity/distance'
import type { Part, PartIs } from '@/rules/activity/partsOf'

// Places of the phone, by their number.
export interface Stretch {
  from: number
  /** included, as `from` is */
  to: number
}

export interface WayLine {
  is: PartIs
  places: Place[]
  /** the number of each */
  ids: number[]
}

// More points than this are not seen on a phone, and are worked out anew for every picture of a moving map.
const MOST_PLACES = 1500
const LEAST_APART_M = 3
// The ground under a line is asked for at least this often.
const FILLED_M = 12

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The parts of a way in two voices: the stretch that is marked, and what lies outside of it. Without a stretch all is marked.
// `without`: what of it is just being put somewhere else.
export function wayLines(
  parts: Part[],
  marked: Stretch | null,
  without: Stretch | null = null,
): { quiet: WayLine[]; ink: WayLine[] } {
  if (!marked) return { quiet: [], ink: thinned(parts) }
  const loud = without
    ? [
        { from: marked.from, to: without.from },
        { from: without.to, to: marked.to },
      ]
    : [marked]
  const isWhole = (part: Part): boolean => loud.some(({ from, to }) => part.from >= from && part.to <= to)
  const ink = loud.flatMap(({ from, to }) =>
    parts
      .filter((part) => part.from < to && part.to > from)
      .map((part) => (part.from >= from && part.to <= to ? part : cut(part, { from, to }))),
  )
  return { quiet: thinned(parts.filter((part) => !isWhole(part))), ink: thinned(ink) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cut({ is, places, ids }: WayLine, { from, to }: Stretch): WayLine {
  const isKept = (_: unknown, i: number): boolean => (ids[i] ?? 0) >= from && (ids[i] ?? 0) <= to
  return { is, places: places.filter(isKept), ids: ids.filter(isKept) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The same way with fewer places. Both ends of each line stay.
function thinned(lines: WayLine[]): WayLine[] {
  const metres = lines.reduce((all, { places }) => all + lengthOf(places), 0)
  const apart = Math.max(LEAST_APART_M, metres / MOST_PLACES)
  return lines.map(({ is, places, ids }) => {
    const kept: number[] = []
    for (const [i, place] of places.entries()) {
      const before = places[kept.at(-1) ?? -1]
      if (!before || i === places.length - 1 || metresBetween(before, place) >= apart) kept.push(i)
    }
    const line = { is, places: kept.flatMap((i) => places[i] ?? []), ids: kept.flatMap((i) => ids[i] ?? []) }
    return is === 'unsure' ? line : filled(line, Math.max(FILLED_M, apart))
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A long straight piece gets places in between, or it would go through a hill instead of over it. Each has the number of the
// one before it.
function filled({ is, places, ids }: WayLine, apart: number): WayLine {
  const all: WayLine = { is, places: [], ids: [] }
  for (const [i, place] of places.entries()) {
    const next = places[i + 1]
    const count = next ? Math.max(1, Math.ceil(metresBetween(place, next) / apart)) : 1
    for (let k = 0; k < count; k++) {
      const share = k / count
      const [lat, lon] = [place.lat, place.lon]
      all.places.push(k && next ? { lat: lat + (next.lat - lat) * share, lon: lon + (next.lon - lon) * share } : place)
      all.ids.push(ids[i] ?? 0)
    }
  }
  return all
}

const lengthOf = (places: Place[]): number =>
  places.reduce((all, place, i) => all + (i ? metresBetween(places[i - 1] ?? place, place) : 0), 0)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// West, south, east, north; null for a line without a place.
export function boundsOf(places: Place[]): [number, number, number, number] | null {
  if (!places.length) return null
  const bounds: [number, number, number, number] = [180, 90, -180, -90]
  for (const { lat, lon } of places) {
    bounds[0] = Math.min(bounds[0], lon)
    bounds[1] = Math.min(bounds[1], lat)
    bounds[2] = Math.max(bounds[2], lon)
    bounds[3] = Math.max(bounds[3], lat)
  }
  return bounds
}

export const placesOf = ({ lat, lon }: Pick<Track, 'lat' | 'lon'>): Place[] =>
  lat.map((north, i) => ({ lat: north, lon: lon[i] ?? 0 }))
