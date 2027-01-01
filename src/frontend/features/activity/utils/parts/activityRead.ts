import { activityKept, activityWhole } from '@/frontend/utils/activity/activityWhole'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { fixesOfLine, rawOf } from '@/shared/calculations/activity/line/fixes'
import type { ActivityWay } from '@/shared/calculations/activity/engine/activityEngine'
import { placeTrusts } from '@/shared/calculations/activity/engine/placeTrusts'
import { tenths } from '@/shared/utils/numbers'
import { withRoom } from '@/shared/calculations/activity/way/withRoom'
import type { Activity } from '@/shared/schemas/activity/activities'
import type { Correction, Fixes } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Saved = Pick<Activity, 'fixes' | 'track' | 'readFrom' | 'startMoved'>

type ActivityRead = Omit<ActivitySavedWay, 'kind' | 'recordedAt'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityRead({ fixes: recorded, track, ...item }: Saved, said: Correction[]): ActivityRead | null {
  const fixes = withRoom(recorded ?? fixesOfLine(track), said)
  const kept = keptWay(fixes, { ...item, track })
  const { shown, moments } = kept ? activityKept(fixes, said, kept) : activityWhole(fixes, said)
  return shown && { ...shown, fixes, moments, raw: rawOf(fixes) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function keptWay(fixes: Fixes, { track, readFrom, startMoved }: Omit<Saved, 'fixes'>): ActivityWay | null {
  if (!readFrom || !track.t.length) return null
  const t = track.t.map((second) => tenths(second + startMoved))
  return { ...readFrom, kind: null, isStanding: false, trusts: placeTrusts(fixes).trusts, track: { ...track, t } }
}
