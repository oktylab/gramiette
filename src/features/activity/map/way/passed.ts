import type { Place } from '@/rules/activity/distance'

// A place of the way, and the second somebody was there.
export interface Passed extends Place {
  t: number
}

// Where somebody was at a moment between two places.
export function along(path: Passed[], t: number): Place | null {
  const next = path.findIndex((place) => place.t >= t)
  const [from, to] = [path[next - 1], path[next] ?? path.at(-1)]
  if (!from || !to) return to ? { lat: to.lat, lon: to.lon } : null
  const share = (t - from.t) / (to.t - from.t || 1)
  return { lat: from.lat + (to.lat - from.lat) * share, lon: from.lon + (to.lon - from.lon) * share }
}
