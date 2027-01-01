import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { LIVE, TRACK } from '@/shared/config/activity/activity'
import { SMOOTH } from '@/shared/config/activity/smooth'
import { networksOff } from './networksOff'
import { satellitesOff } from './satellitesOff'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type Trust = 'sure' | 'rough' | 'vague' | 'beside' | 'added'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface PlaceTrusts {
  trusts: Trust[]
  offs: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function placeTrusts(fixes: Fixes): PlaceTrusts {
  const { t, acc, line, room = 0 } = fixes
  const others = new Set(fixes.networks)
  const leastRough = TRACK.worstAccuracy * SMOOTH.drift
  const isAdded = t.map((_, i) => i < room || i >= t.length - room)
  const offOfSatellites = satellitesOff(
    fixes,
    t.map((_, i) => !line && !isAdded[i] && !others.has(i)),
  )
  const own = t.map((at, i) => {
    const wanders = others.has(i) ? 0 : offOfSatellites(at)
    return Math.max((acc[i] ?? 0) * SMOOTH.drift, wanders > leastRough ? wanders : 0)
  })
  const isSure = own.map((off, i) => !isAdded[i] && (!!line || (!others.has(i) && off <= leastRough)))
  const offOfNetworks = networksOff(fixes, isSure)
  return {
    trusts: trustsOf(fixes, { isSure, isAdded, others }),
    offs: own.map((off, i) => (others.has(i) ? Math.max(off, offOfNetworks) : off)),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Known {
  isSure: boolean[]
  isAdded: boolean[]
  others: Set<number>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function trustsOf({ t, after }: Fixes, { isSure, isAdded, others }: Known): Trust[] {
  const breaks = new Set(after)
  let heard = -Infinity
  return t.map((at, i) => {
    if (isAdded[i]) return 'added'
    if (breaks.has(i)) heard = -Infinity
    if (isSure[i]) heard = at
    if (isSure[i]) return 'sure'
    if (at - heard > LIVE.lostAfter) return 'rough'
    return others.has(i) ? 'beside' : 'vague'
  })
}
