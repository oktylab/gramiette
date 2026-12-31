import { MAP_TURN } from '@/frontend/config/map/mapCamera'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapBearing(from: number, to: number, ms: number): number {
  const left = ((((to - from + 180) % 360) + 360) % 360) - 180
  if (Math.abs(left) < MAP_TURN.leastDegrees) return from
  const step = left * (1 - Math.exp(-ms / MAP_TURN.takesMs))
  const most = MAP_TURN.fastestDegreesPerMs * ms
  return from + Math.max(-most, Math.min(most, step))
}
