import { metresBetween, type Place } from './distance'

// Metres back that say where somebody goes. A phone in the hand wanders by a few.
const BACK = 20
const DEGREE = Math.PI / 180

// Degrees from north, clockwise, of the last steps of a line. Null as long as it is too short to say.
export function headingOf({ lat, lon }: { lat: number[]; lon: number[] }): number | null {
  const place = (i: number): Place => ({ lat: lat[i] ?? 0, lon: lon[i] ?? 0 })
  const here = place(lat.length - 1)
  const from = lat.findLastIndex((_, i) => metresBetween(place(i), here) >= BACK)
  if (from < 0) return null
  const before = place(from)
  const east = (here.lon - before.lon) * Math.cos(here.lat * DEGREE)
  return (Math.atan2(east, here.lat - before.lat) / DEGREE + 360) % 360
}
