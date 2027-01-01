import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { ROUGH } from '@/shared/config/activity/smooth'
import { metresBetween, placeOn } from '@/shared/calculations/activity/line/line'
import { median } from '@/shared/utils/numbers'
import { bendAt } from './bend'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function networksOff(fixes: Fixes, isSure: boolean[]): number {
  const { networks = [] } = fixes
  const besides = networks.flatMap((i) => besideSatellites(fixes, isSure, i))
  const all = besides.length ? besides : bendsOf(fixes, networks)
  return all.length ? median(all) * ROUGH.middleToSpread : 0
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function besideSatellites(fixes: Fixes, isSure: boolean[], i: number): number[] {
  const { t } = fixes
  const near = [i - 1, i + 1].filter((k) => isSure[k] && Math.abs((t[k] ?? 0) - (t[i] ?? 0)) <= ROUGH.every)
  return near.length ? [Math.min(...near.map((k) => metresBetween(placeOn(fixes, i), placeOn(fixes, k))))] : []
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bendsOf(fixes: Fixes, networks: number[]): number[] {
  const spots = networks.filter((i, k) => {
    return !k || metresBetween(placeOn(fixes, i), placeOn(fixes, networks[k - 1] ?? i)) > ROUGH.sameSpot
  })
  return spots.slice(2).map((after, k) => bendAt(fixes, spots[k] ?? after, spots[k + 1] ?? after, after))
}
