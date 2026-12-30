import type { Fixes } from '@/domain/activity'

export interface FilePlace {
  /** a moment, in ms */
  at: number
  lat: number
  lon: number
  /** metres above the sea */
  h: number | null
  /** metres, how far off it may be; not there where the file does not say */
  acc?: number | undefined
  /** m/s */
  speed?: number | undefined
  /** hPa */
  air?: number | undefined
  /** degrees from north that the phone pointed to */
  heading?: number | undefined
  /** metres above the sea of the ground, as a map had it */
  ground?: number | undefined
}

// What there can be where somebody goes: metres above the sea, hPa, m/s, and degrees.
const HEIGHT = { least: -1000, most: 20_000 }
const AIR = { least: 200, most: 1200 }
const SPEED = { least: 0, most: Infinity }
const TURN = { least: 0, most: 360 }

// The places of a file. One that says how sure each of them is holds what a phone gave, and is read like that. Any other is a
// line that the other app has read already, so it is not read again. `pieces`: a break is between two of them.
export function fixesOfPlaces(pieces: FilePlace[][], start: number): Fixes {
  const fixes: Fixes = { t: [], lat: [], lon: [], h: [], acc: [], air: [], speed: [], after: [] }
  if (!pieces.flat().every(({ acc }) => acc)) fixes.line = 'satellites'
  if (pieces.flat().some(({ heading }) => heading !== undefined)) fixes.heading = []
  if (pieces.flat().some(({ ground }) => ground !== undefined)) fixes.ground = []
  let last = -1
  for (const piece of pieces) {
    let isFirst = true
    for (const { at, lat, lon, h, acc = 0, speed, air, heading, ground } of piece) {
      const t = (at - start) / 1000
      // a clock that was set back on the way
      if (t < 0 || t <= last || !isOnEarth(lat, lon)) continue
      if (isFirst && fixes.t.length) fixes.after.push(fixes.t.length)
      isFirst = false
      last = t
      fixes.t.push(t)
      fixes.lat.push(lat)
      fixes.lon.push(lon)
      fixes.h.push(within(HEIGHT, h))
      fixes.acc.push(acc)
      fixes.air.push(within(AIR, air))
      fixes.speed.push(within(SPEED, speed))
      fixes.heading?.push(within(TURN, heading))
      fixes.ground?.push(within(HEIGHT, ground))
    }
  }
  return fixes
}

const within = ({ least, most }: typeof HEIGHT, value: number | null | undefined): number | null =>
  typeof value === 'number' && value >= least && value <= most ? value : null

// 0, 0 is what is written where nothing was known.
const isOnEarth = (lat: number, lon: number): boolean =>
  Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)
