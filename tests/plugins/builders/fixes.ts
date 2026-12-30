import type { Fixes, StreetLine } from '@/domain/activity'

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
  /** degrees from north; the phone kept none when no place has one */
  heading?: number
  /** metres above the sea on the map; there was none when no place has one */
  ground?: number | null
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
    ...(places.some(({ heading }) => heading !== undefined) && {
      heading: places.map(({ heading = null }) => heading),
    }),
    ...(places.some(({ ground }) => ground !== undefined) && { ground: places.map(({ ground = null }) => ground) }),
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

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What was known of a way after so many places.
export function upTo(
  { t, lat, lon, h, acc, air, speed, heading, ground, after, ...rest }: Fixes,
  places: number,
): Fixes {
  const first = <V>(list: V[]): V[] => list.slice(0, places)
  return {
    ...rest,
    t: first(t),
    lat: first(lat),
    lon: first(lon),
    h: first(h),
    acc: first(acc),
    air: first(air),
    speed: first(speed),
    heading: heading && first(heading),
    ground: ground && first(ground),
    after: after.filter((i) => i < places),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// A street of the map from one corner to the next, each in metres to the north and to the east.
export function streetOf(kind: string, ...corners: [number, number][]): StreetLine {
  return {
    kind,
    lat: corners.map(([north]) => north / DEGREE),
    lon: corners.map(([, east]) => east / DEGREE),
  }
}
