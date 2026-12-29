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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// How far each next place is off, in metres: it wanders as it does for a phone, the same way in every run.
export function wandering(metres: number): () => { north: number; east: number } {
  let seed = 7
  const next = (): number => {
    seed = (seed * 16_807) % 2_147_483_647
    return seed / 2_147_483_647
  }
  let off = { north: 0, east: 0 }
  // each place is off much like the one before it, by `metres` on average
  const step = (before: number): number =>
    0.9 * before + metres * Math.sqrt(1 - 0.81) * Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next())
  return () => (off = { north: step(off.north), east: step(off.east) })
}
