import type { UiSpan } from '@/frontend/schemas/uiShapes'
import { MAP_LINE } from '@/frontend/config/map/mapLine'
import { lengthOf, metresBetween, type LinePlace } from '@/shared/calculations/activity/line/line'
import type { ActivityPart, ActivityPartIs } from '@/frontend/schemas/activityParts'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapWayLine {
  is: ActivityPartIs
  places: LinePlace[]
  ids: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapWayLines(
  parts: readonly ActivityPart[],
  marked: UiSpan | null,
  without: UiSpan | null = null,
): { quiet: MapWayLine[]; ink: MapWayLine[] } {
  if (!marked) return { quiet: [], ink: thinned(parts) }
  const loud = without
    ? [
        { from: marked.from, to: without.from },
        { from: without.to, to: marked.to },
      ]
    : [marked]
  const isWhole = (part: ActivityPart): boolean => loud.some(({ from, to }) => part.from >= from && part.to <= to)
  const ink = loud.flatMap(({ from, to }) =>
    parts
      .filter((part) => part.from < to && part.to > from)
      .map((part) => (part.from >= from && part.to <= to ? part : cut(part, { from, to }))),
  )
  return { quiet: thinned(parts.filter((part) => !isWhole(part))), ink: thinned(ink) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapWayAhead(parts: readonly ActivityPart[], from: number): MapWayLine[] {
  const span = { from, to: Infinity }
  return thinned(parts.filter(({ to }) => to > from).map((part) => (part.from >= from ? part : cut(part, span))))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function cut({ is, places, ids }: MapWayLine, { from, to }: UiSpan): MapWayLine {
  const isKept = (_: unknown, i: number): boolean => (ids[i] ?? 0) >= from && (ids[i] ?? 0) <= to
  return { is, places: places.filter(isKept), ids: ids.filter(isKept) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function thinned(lines: readonly MapWayLine[]): MapWayLine[] {
  const metres = lines.reduce((all, { places }) => all + lengthOf(places), 0)
  const apart = Math.max(MAP_LINE.leastApartM, metres / MAP_LINE.mostPlaces)
  return lines.map(({ is, places, ids }) => {
    const kept: number[] = []
    for (const [i, place] of places.entries()) {
      const before = places[kept.at(-1) ?? -1]
      if (!before || i === places.length - 1 || metresBetween(before, place) >= apart) kept.push(i)
    }
    const line = { is, places: kept.flatMap((i) => places[i] ?? []), ids: kept.flatMap((i) => ids[i] ?? []) }
    return is === 'unsure' ? line : filled(line, Math.max(MAP_LINE.filledM, apart))
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function filled({ is, places, ids }: MapWayLine, apart: number): MapWayLine {
  const all: MapWayLine = { is, places: [], ids: [] }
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
