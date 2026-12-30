import type { Track } from '@/domain/activity'

const DEGREE = 111_195

interface Way extends Partial<Track> {
  places: number
  took?: (place: number) => number
  height?: (place: number) => number | null
}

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
