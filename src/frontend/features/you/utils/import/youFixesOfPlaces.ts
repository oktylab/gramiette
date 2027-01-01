import { YOU_IMPORT_LIMITS } from '@/frontend/features/you/config/youImport'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouFilePlace {
  at: number
  lat: number
  lon: number
  h: number | null
  acc?: number | undefined
  speed?: number | undefined
  air?: number | undefined
  heading?: number | undefined
  ground?: number | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function youFixesOfPlaces(pieces: YouFilePlace[][], start: number): Fixes {
  const { heightM, airHpa, speedMps, headingDegrees } = YOU_IMPORT_LIMITS
  const fixes: Fixes = { t: [], lat: [], lon: [], h: [], acc: [], air: [], speed: [], after: [] }
  if (!pieces.flat().every(({ acc }) => acc)) fixes.line = 'satellites'
  if (pieces.flat().some(({ heading }) => heading !== undefined)) fixes.heading = []
  if (pieces.flat().some(({ ground }) => ground !== undefined)) fixes.ground = []
  let last = -1
  for (const piece of pieces) {
    let isFirst = true
    for (const { at, lat, lon, h, acc = 0, speed, air, heading, ground } of piece) {
      const t = (at - start) / 1000
      if (t < 0 || t <= last || !isOnEarth(lat, lon)) continue
      if (isFirst && fixes.t.length) fixes.after.push(fixes.t.length)
      isFirst = false
      last = t
      fixes.t.push(t)
      fixes.lat.push(lat)
      fixes.lon.push(lon)
      fixes.h.push(within(heightM, h))
      fixes.acc.push(acc)
      fixes.air.push(within(airHpa, air))
      fixes.speed.push(within(speedMps, speed))
      fixes.heading?.push(within(headingDegrees, heading))
      fixes.ground?.push(within(heightM, ground))
    }
  }
  return fixes
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function within({ least, most }: { least: number; most: number }, value: number | null | undefined): number | null {
  return typeof value === 'number' && value >= least && value <= most ? value : null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOnEarth(lat: number, lon: number): boolean {
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat !== 0 || lon !== 0)
}
