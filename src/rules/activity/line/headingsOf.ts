import type { Fixes, Track } from '@/domain/activity'
import { metresAlong } from './line'

const REACH_M = 5

const LEAST_M = 2

const DEGREE_M = 111_195

type Line = Pick<Track, 'lat' | 'lon'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function headingsOf({ t }: Pick<Fixes, 't'>, track: Track): (number | null)[] {
  const along = metresAlong(track)
  const piece = piecesOf(track)
  const near = (i: number, step: 1 | -1): number => {
    let to = i
    while (piece[to + step] === piece[i] && Math.abs((along[to] ?? 0) - (along[i] ?? 0)) < REACH_M) to += step
    return to
  }
  const onLine = track.t.map((_, i) => towards(track, near(i, -1), near(i, 1)))
  const first = onLine.find((degrees) => degrees !== null) ?? null
  let [at, last] = [0, first]
  return t.map((second) => {
    while ((track.t[at] ?? Infinity) <= second) last = onLine[at++] ?? last
    return last
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function piecesOf({ t, after }: Track): number[] {
  const breaks = new Set(after)
  let piece = 0
  return t.map((_, i) => (piece += breaks.has(i) ? 1 : 0))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function towards({ lat, lon }: Line, from: number, to: number): number | null {
  const [south = 0, west = 0, north = 0, east = 0] = [lat[from], lon[from], lat[to], lon[to]]
  const up = (north - south) * DEGREE_M
  const right = (east - west) * DEGREE_M * Math.cos((south * Math.PI) / 180)
  if (Math.hypot(up, right) < LEAST_M) return null
  return Math.round((Math.atan2(right, up) * 180) / Math.PI + 360) % 360
}
