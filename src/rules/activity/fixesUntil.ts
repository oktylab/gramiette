import type { Fixes } from '@/domain/activity'

// What the phone had said by then. The first place is always there.
export function fixesUntil(fixes: Fixes, second: number): Fixes {
  const { t, lat, lon, h, acc, air, speed, heading, ground, after } = fixes
  const next = t.findIndex((moment) => moment > second)
  if (next < 0) return fixes
  const count = Math.max(1, next)
  return {
    ...fixes,
    t: t.slice(0, count),
    lat: lat.slice(0, count),
    lon: lon.slice(0, count),
    h: h.slice(0, count),
    acc: acc.slice(0, count),
    air: air.slice(0, count),
    speed: speed.slice(0, count),
    heading: heading?.slice(0, count),
    ground: ground?.slice(0, count),
    after: after.filter((i) => i < count),
  }
}
