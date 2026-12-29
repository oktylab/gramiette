import type { Fixes, Track } from '@/domain/activity'

// Of a way too short for a line, the one place the phone was surest of. Null when it never knew one.
export function placeOf({ t, lat, lon, h, acc }: Fixes): Track | null {
  const best = acc.indexOf(Math.min(...acc))
  const [when, north, east] = [t[best], lat[best], lon[best]]
  if (when === undefined || north === undefined || east === undefined) return null
  return { v: 1, t: [when], lat: [north], lon: [east], h: [h[best] ?? null], after: [], air: false }
}
