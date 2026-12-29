import type { Track } from '@/domain/activity'

// One degree to the north, in metres.
const DEGREE = 111_195

interface Way extends Partial<Track> {
  places: number
  /** seconds a step took */
  took?: (place: number) => number
  height?: (place: number) => number | null
}

// A line with a place every 10 m to the north, as it is kept: 5 seconds for each step, on the level.
export function trackOfPlaces({ places, took = () => 5, height = () => 0, ...over }: Way): Track {
  const each = Array.from({ length: places }, (_, i) => i)
  let now = 0
  return {
    v: 1,
    t: each.map((i) => (now += i ? took(i) : 0)),
    lat: each.map((i) => (i * 10) / DEGREE),
    lon: each.map(() => 0),
    h: each.map(height),
    after: [],
    air: true,
    ...over,
  }
}
