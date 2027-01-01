import type { RecorderHeard } from '@/frontend/services/recorder/RecorderWhereabouts'
import { rawOf } from '@/shared/calculations/activity/line/fixes'
import type { Fixes } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityHeardPlaces(fixes: Fixes): RecorderHeard[] {
  const said = fixes.heard?.places.map(({ accuracy }) => accuracy) ?? fixes.acc
  return rawOf(fixes).flatMap((place, i) => {
    const acc = said[i]
    return typeof acc === 'number' ? [{ ...place, acc, t: fixes.t[i] ?? 0 }] : []
  })
}
