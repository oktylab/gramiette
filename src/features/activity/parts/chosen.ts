import type { Stretch } from '@/features/activity/map/way/lines/wayLines'
import type { Place } from '@/rules/activity/distance'
import type { Part } from '@/rules/activity/partsOf'
import { nearestStep } from './nearestStep'
import { partAt } from './partAt'
import type { SavedWay } from './useParts'

// What is looked at: a stretch of the way, and maybe one point in it.
export interface Chosen {
  stretch: Stretch
  /** the number of the point that is taken */
  point: number | null
  /** the next tap on the map is where the point belongs */
  isPutting: boolean
  /** where the map goes */
  focus: Place[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// All the phone said there comes into view, also where it wandered beside the line.
export function ofPart({ fixes }: SavedWay, { from, to, places, strays }: Part): Chosen {
  const recorded = fixes.t.flatMap((_, i): Place[] =>
    i > from && i < to ? [{ lat: fixes.lat[i] ?? 0, lon: fixes.lon[i] ?? 0 }] : [],
  )
  const near = recorded.filter(({ lat, lon }) => !strays.some((stray) => stray.lat === lat && stray.lon === lon))
  return { stretch: { from, to }, point: null, isPutting: false, focus: [...places, ...near] }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The stretch stays while the point is in it.
export function ofPoint({ track, at, parts }: SavedWay, step: number, before: Chosen): Chosen {
  const id = at[step] ?? 0
  const { from, to } = before.stretch
  const part = id >= from && id <= to ? null : partAt(parts, { from: id, to: id + 1 })
  return {
    stretch: part ? { from: part.from, to: part.to } : before.stretch,
    point: id,
    isPutting: false,
    focus: [{ lat: track.lat[step] ?? 0, lon: track.lon[step] ?? 0 }],
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A tap on the way opens the part it is on, and while the points are shown it takes the one there.
export function ofTap(way: SavedWay, id: number, isPoint: boolean, before: Chosen | null): Chosen | null {
  if (before && (isPoint || before.point !== null)) return ofPoint(way, nearestStep(way.at, id), before)
  const part = partAt(way.parts, { from: id, to: id + 1 })
  return part && ofPart(way, part)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The part or the point `by` further on; null at the end of the way.
export function ofNext(way: SavedWay, before: Chosen, by: 1 | -1): Chosen | null {
  if (before.point !== null) {
    const step = nearestStep(way.at, before.point) + by
    return step in way.at ? ofPoint(way, step, before) : null
  }
  const part = partAt(way.parts, before.stretch)
  const next = part && way.parts[way.parts.indexOf(part) + by]
  return next ? ofPart(way, next) : null
}
