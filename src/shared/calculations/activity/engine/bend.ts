import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { metresBetween, placeOn } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function bendAt(fixes: Pick<Fixes, 't' | 'lat' | 'lon'>, before: number, here: number, after: number): number {
  const [began = 0, now = 0, ended = 0] = [fixes.t[before], fixes.t[here], fixes.t[after]]
  const share = ended > began ? (now - began) / (ended - began) : 0
  const [from, to] = [placeOn(fixes, before), placeOn(fixes, after)]
  const between = { lat: from.lat + share * (to.lat - from.lat), lon: from.lon + share * (to.lon - from.lon) }
  return metresBetween(placeOn(fixes, here), between)
}
