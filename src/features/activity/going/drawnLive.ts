import type { Fixes } from '@/domain/activity'
import type { Unsure } from '@/features/activity/map/way/drawHere'
import type { ShownWay } from '@/features/activity/map/way/shownWay'
import { partsOf } from '@/rules/activity/partsOf'
import { rawOf } from '@/rules/activity/rawOf'
import { surePlaces } from '@/rules/activity/trackOf'
import type { Way } from '@/rules/activity/wayOf'
import { tailOf } from './tailOf'
import { unsureOf } from './unsureOf'

export interface DrawnLive {
  way: ShownWay | null
  /** the newest part, from the last place that counts to the dot */
  unsure: Unsure | null
}

// How the places so far are drawn while somebody goes, and when that goes again.
export function drawnLive(fixes: Fixes, way: Way, isPaused: boolean): DrawnLive {
  const { track, at } = way
  const all = track && { track, at, parts: partsOf(fixes, way), raw: rawOf(fixes) }
  if (isPaused) return { way: all, unsure: null }
  // while the phone finds out where it is, the dot is where it says, and not on the line
  if (!all || !surePlaces(fixes).at(-1)) return { way: all, unsure: unsureOf(fixes, way, []) }
  const { way: kept, tail } = tailOf(all)
  return { way: kept, unsure: unsureOf(fixes, way, tail) }
}
