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
}

const LOWEST = -1000
const HIGHEST = 20_000

// The places of a file. One that says how sure each of them is holds what a phone gave, and is read like that. Any other is a
// line that the other app has read already, so it is not read again. `pieces`: a break is between two of them.
export function fixesOfPlaces(pieces: FilePlace[][], start: number): Fixes {
  const fixes: Fixes = { t: [], lat: [], lon: [], h: [], acc: [], air: [], speed: [], after: [] }
  if (!pieces.flat().every(({ acc }) => acc)) fixes.line = 'satellites'
  let last = -1
  for (const piece of pieces) {
    let isFirst = true
    for (const { at, lat, lon, h, acc = 0 } of piece) {
      const t = (at - start) / 1000
      // a clock that was set back on the way
      if (t < 0 || t <= last || !isOnEarth(lat, lon)) continue
      if (isFirst && fixes.t.length) fixes.after.push(fixes.t.length)
      isFirst = false
      last = t
      fixes.t.push(t)
      fixes.lat.push(lat)
      fixes.lon.push(lon)
      fixes.h.push(h !== null && h > LOWEST && h < HIGHEST ? h : null)
      fixes.acc.push(acc)
      fixes.air.push(null)
      fixes.speed.push(null)
    }
  }
  return fixes
}

// 0, 0 is what is written where nothing was known.
const isOnEarth = (lat: number, lon: number): boolean =>
  Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)
