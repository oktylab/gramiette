import type { Fixes } from '@/domain/activity'

// One degree to the north, in metres.
const DEGREE = 111_195

interface At {
  /** metres */
  north: number
  east?: number
  h?: number | null
  acc?: number
  air?: number
  speed?: number | null
}

// What a phone says once a second, near the point where the equator meets the first meridian.
export function fixesOf(seconds: number, at: (t: number) => At): Fixes {
  const t = Array.from({ length: seconds }, (_, second) => second)
  const places = t.map(at)
  return {
    t,
    lat: places.map(({ north }) => north / DEGREE),
    lon: places.map(({ east = 0 }) => east / DEGREE),
    h: places.map(({ h = 100 }) => h),
    acc: places.map(({ acc = 5 }) => acc),
    air: places.map(({ air = null }) => air),
    speed: places.map(({ speed = null }) => speed),
    after: [],
  }
}
