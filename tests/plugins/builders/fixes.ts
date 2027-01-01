import type { Fixes, StreetLine } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface At {
  north: number
  east?: number
  h?: number | null
  acc?: number
  air?: number
  speed?: number | null
  heading?: number
  ground?: number | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const degrees = (metres: number): number => metres / 111_195

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function fixesOf(seconds: number, at: (t: number) => At): Fixes {
  const t = Array.from({ length: seconds }, (_, second) => second)
  const places = t.map(at)
  return {
    t,
    lat: places.map(({ north }) => degrees(north)),
    lon: places.map(({ east = 0 }) => degrees(east)),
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
export function wandering(metres: number): () => { north: number; east: number } {
  let seed = 7
  const next = (): number => {
    seed = (seed * 16_807) % 2_147_483_647
    return seed / 2_147_483_647
  }
  let off = { north: 0, east: 0 }
  const step = (before: number): number =>
    0.9 * before + metres * Math.sqrt(1 - 0.81) * Math.sqrt(-2 * Math.log(next())) * Math.cos(2 * Math.PI * next())
  return () => (off = { north: step(off.north), east: step(off.east) })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
export function ofNetworks({ t, lat, lon, h, acc, air, speed }: Fixes, seconds: number): Fixes {
  const taken = <V>(list: V[]): V[] => list.filter((_, i) => i % seconds === 0)
  const places = { t: taken(t), lat: taken(lat), lon: taken(lon), h: taken(h), acc: taken(acc), air: taken(air) }
  return { ...places, speed: taken(speed), after: [], networks: places.t.map((_, i) => i) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function streetOf(kind: string, ...corners: [number, number][]): StreetLine {
  return {
    kind,
    lat: corners.map(([north]) => degrees(north)),
    lon: corners.map(([, east]) => degrees(east)),
  }
}
