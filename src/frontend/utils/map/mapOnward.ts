import { MAP_LINE } from '@/frontend/config/map/mapLine'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'
import { type LinePlace, lengthOf, metresBetween } from '@/shared/calculations/activity/line/line'
import { offOf, type MapPassed, passedAt } from './mapPassed'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapOnward {
  path: MapPassed[]
  until: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapOnward({ track, at, parts }: MapShownWay, second: number): MapOnward {
  const path = track.t.map((t, i): MapPassed => ({ t, lat: track.lat[i] ?? 0, lon: track.lon[i] ?? 0 }))
  const next = path.findIndex(({ t }) => t > second)
  const here = passedAt(path, second)
  const isWalked = (i: number): boolean =>
    parts.some(
      ({ is, from, to }) => (is === 'gone' || is === 'stop') && from <= (at[i - 1] ?? -1) && to >= (at[i] ?? Infinity),
    )
  if (next < 1 || !here) return { path: [], until: at.at(next < 0 ? -1 : 0) ?? 0 }
  let [last, metres] = [next - 1, 0]
  while (metres < MAP_LINE.joinsWithinM && isWalked(last + 1)) {
    metres += metresBetween(last < next ? here : (path[last] ?? here), path[last + 1] ?? here)
    last++
  }
  return { path: last < next ? [] : path.slice(0, last + 1), until: at[last] ?? 0 }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapJoined(path: MapPassed[], dot: LinePlace, second: number): LinePlace[] {
  const here = passedAt(path, second)
  const ahead = path.filter(({ t }) => t > second)
  if (!here || !ahead.length) return []
  const off = offOf(dot, here)
  const metres = lengthOf([here, ...ahead])
  const share = (i: number): number => (metres ? 1 - lengthOf([here, ...ahead.slice(0, i + 1)]) / metres : 0)
  return [dot, ...ahead.map(({ lat, lon }, i) => ({ lat: lat + off.lat * share(i), lon: lon + off.lon * share(i) }))]
}
