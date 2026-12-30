import { EARTH_M } from '@/domain/units'
import type { Track } from '@/domain/activity'
import type { Part } from '@/rules/activity/parts/Judge'

export interface Place {
  lat: number
  lon: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function alongAt(t: number[], along: number[], at: number): number {
  let [low, high] = [0, t.length - 1]
  if (at <= (t[low] ?? 0)) return 0
  if (at >= (t[high] ?? 0)) return along[high] ?? 0
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if ((t[middle] ?? 0) <= at) low = middle
    else high = middle
  }
  const [began = 0, ended = 0] = [t[low], t[high]]
  const [before = 0, after = 0] = [along[low], along[high]]
  return before + (ended > began ? (at - began) / (ended - began) : 0) * (after - before)
}

const inRadians = (degrees: number): number => (degrees * Math.PI) / 180

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function metresBetween(from: Place, to: Place): number {
  const north = Math.sin(inRadians(to.lat - from.lat) / 2)
  const east = Math.sin(inRadians(to.lon - from.lon) / 2)
  const share = north * north + Math.cos(inRadians(from.lat)) * Math.cos(inRadians(to.lat)) * east * east
  return 2 * EARTH_M * Math.asin(Math.min(1, Math.sqrt(share)))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function metresAlong({ lat, lon, after }: { lat: number[]; lon: number[]; after: number[] }): number[] {
  const breaks = new Set(after)
  const along: number[] = []
  for (const [i, north] of lat.entries()) {
    const gone = along[i - 1]
    if (gone === undefined) along.push(0)
    else {
      const before = { lat: lat[i - 1] ?? 0, lon: lon[i - 1] ?? 0 }
      along.push(gone + (breaks.has(i) ? 0 : metresBetween(before, { lat: north, lon: lon[i] ?? 0 })))
    }
  }
  return along
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function alongOf(parts: Part[]): ReadonlyMap<number, number> {
  const gone = new Map<number, number>()
  let metres = 0
  for (const { is, places, ids } of parts) {
    const [first, last] = [places[0], places.at(-1)]
    const step = is === 'unsure' && first && last ? metresBetween(first, last) / places.length : null
    for (const [i, place] of places.entries()) {
      const before = places[i - 1]
      if (before) metres += step ?? metresBetween(before, place)
      gone.set(ids[i] ?? 0, metres)
    }
  }
  return new Map([...gone].map(([id, far]) => [id, metres ? far / metres : 0]))
}

export const lengthOf = (places: Place[]): number =>
  places.reduce((all, place, i) => all + (i ? metresBetween(places[i - 1] ?? place, place) : 0), 0)

export const placesOf = ({ lat, lon }: Pick<Track, 'lat' | 'lon'>): Place[] =>
  lat.map((north, i) => ({ lat: north, lon: lon[i] ?? 0 }))
