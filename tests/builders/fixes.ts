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
    after: [],
  }
}

// How the place of a phone wanders: by so many metres, slowly, and the same in every run.
export function noise(metres: number): () => { north: number; east: number } {
  const keeps = 0.97
  const fresh = metres * Math.sqrt(1 - keeps * keeps)
  let seed = 7
  const chance = (): number => {
    seed = (seed * 16_807) % 2_147_483_647
    return seed / 2_147_483_647
  }
  const normal = (): number => Math.sqrt(-2 * Math.log(chance())) * Math.cos(2 * Math.PI * chance())
  let [north, east] = [0, 0]
  return () => {
    north = keeps * north + fresh * normal()
    east = keeps * east + fresh * normal()
    return { north, east }
  }
}
