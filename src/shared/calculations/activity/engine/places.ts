import { SMOOTH } from '@/shared/config/activity/smooth'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import { type LinePlace, placeOn } from '@/shared/calculations/activity/line/line'
import type { Said } from '@/shared/calculations/activity/way/said'
import type { PlaceTrusts } from './placeTrusts'
import { isBridged, isDrawnAt } from '@/shared/calculations/activity/way/sure'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface Place extends LinePlace {
  i: number
  t: number
  acc: number
  off: number
  speed: number | null
  bearing: number | null
  bearingOff: number
  isOfNetworks: boolean
  isRough: boolean
  isBeside: boolean
  isAfterBreak: boolean
  isSaid: boolean
  isFixed: boolean
  isDrawn: boolean
  isEdge: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function placesIn(fixes: Fixes, said: Said, { trusts, offs }: PlaceTrusts): Place[] {
  const [breaks, others] = [new Set(fixes.after), new Set(fixes.networks)]
  let isAfterBreak = false
  return said.is.flatMap((what, i) => {
    isAfterBreak ||= what === 'break' || (breaks.has(i) && !isBridged(said, i))
    if (isLeftOut(fixes, said, i)) return []
    const isRecorded = what === 'recorded'
    const isOfNetworks = isRecorded && others.has(i)
    const place: Place = {
      ...placeAt(fixes, said, i),
      off: isRecorded ? (offs[i] ?? 0) : (fixes.acc[i] ?? 0) * SMOOTH.drift,
      isOfNetworks,
      isRough: isRecorded && trusts[i] !== 'sure',
      isBeside: isRecorded && trusts[i] !== 'sure' && trusts[i] !== 'rough',
      isAfterBreak,
    }
    isAfterBreak = false
    return [place]
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isLeftOut({ t, room = 0 }: Fixes, { is, stands }: Said, i: number): boolean {
  if (stands.has(i) || is[i] === 'gone') return false
  return is[i] !== 'recorded' || i < room || i >= t.length - room
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Own = 'off' | 'isOfNetworks' | 'isRough' | 'isBeside' | 'isAfterBreak'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function placeAt(fixes: Fixes, said: Said, i: number): Omit<Place, Own> {
  const { t, acc, speed, room = 0 } = fixes
  const { is, stands } = said
  const isAdded = !!room && (i === 0 || i === t.length - 1)
  return {
    i,
    t: t[i] ?? 0,
    ...(stands.get(i) ?? placeOn(fixes, i)),
    acc: acc[i] ?? 0,
    speed: speed[i] ?? null,
    ...bearingAt(fixes, i),
    isSaid: is[i] !== 'recorded',
    isFixed: stands.has(i),
    isDrawn: isDrawnAt(said, i) && !isAdded,
    isEdge: is[i] === 'gone' && (is[i - 1] !== 'gone' || is[i + 1] !== 'gone'),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bearingAt({ heard, room = 0 }: Fixes, i: number): Pick<Place, 'bearing' | 'bearingOff'> {
  const { bearing = null, bearingAccuracyDegrees } = heard?.places[i - room] ?? {}
  return { bearing, bearingOff: bearingAccuracyDegrees ?? SMOOTH.bearingUsual }
}
