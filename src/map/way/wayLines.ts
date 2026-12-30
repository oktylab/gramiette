import type { Stretch } from '@/map/mapView'
import { lengthOf, metresBetween, type Place } from '@/rules/activity/line/line'
import type { Part, PartIs } from '@/rules/activity/parts/Judge'

const MOST_PLACES = 1500

const LEAST_APART_M = 3

const FILLED_M = 12

export interface WayLine {
  is: PartIs
  places: Place[]
  ids: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
