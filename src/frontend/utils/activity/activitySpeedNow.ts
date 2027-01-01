import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { LIVE } from '@/shared/config/activity/activity'
import { mean } from '@/shared/utils/numbers'
import { KMH } from '@/shared/config/system/units'
import { metresBetween } from '@/shared/calculations/activity/line/line'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activitySpeedNow(fixes: Fixes): number {
  const until = fixes.t.length
  const start = fixes.after.findLast((i) => i < until) ?? 0
  const felt = fixes.speed.slice(Math.max(start, until - LIVE.speedOver), until).filter((speed) => speed !== null)
  if (felt.length) return mean(felt) * KMH
  const half = Math.min(LIVE.placesOver, Math.floor((until - start) / 2))
  if (!half) return 0
  const [before, later] = [middleOf(fixes, until - 2 * half, until - half), middleOf(fixes, until - half, until)]
  return (metresBetween(before, later) / Math.max(1, later.t - before.t)) * KMH
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const middleOf = ({ t, lat, lon }: Fixes, from: number, to: number): { t: number; lat: number; lon: number } => ({
  t: mean(t.slice(from, to)),
  lat: mean(lat.slice(from, to)),
  lon: mean(lon.slice(from, to)),
})
