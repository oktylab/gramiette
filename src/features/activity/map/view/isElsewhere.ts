import type { MapView } from '@/features/activity/map/mapView'

// The map goes to its place again when one of these changed.
const KEEPS = ['track', 'at', 'is3d', 'focus'] as const

// What was put right on a stretch that is still looked at moves nothing.
export function isElsewhere(before: MapView, view: MapView): boolean {
  const isPutRight = !!view.focus && view.focus === before.focus && view.is3d === before.is3d
  return !isPutRight && KEEPS.some((key) => view[key] !== before[key])
}
