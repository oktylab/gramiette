import type { Place } from '@/rules/activity/line/line'

const RAW_APART = 4.5

const WORLD = 512

export function apart(places: Place[], zoom: number): Place[] {
  const wide = (RAW_APART * 360) / (WORLD * 2 ** zoom)
  const high = wide * Math.cos(((places[0]?.lat ?? 0) * Math.PI) / 180)
  const taken = new Set<string>()
  return places.filter(({ lat, lon }) => {
    const square = `${Math.round(lon / wide)} ${Math.round(lat / high)}`
    if (taken.has(square)) return false
    taken.add(square)
    return true
  })
}
