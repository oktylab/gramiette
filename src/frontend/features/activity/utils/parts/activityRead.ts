import { activityParts } from './activityParts'
import type { ActivitySavedWay } from '@/frontend/features/activity/schemas/activitySavedWay'
import { fixesOfLine, rawOf } from '@/shared/calculations/activity/line/fixes'
import { momentsOf, activityWay } from '@/shared/calculations/activity/way/way'
import { withRoom } from '@/shared/calculations/activity/way/withRoom'
import type { Activity } from '@/shared/schemas/activity/activities'
import type { Correction } from '@/shared/schemas/activity/activityTrack'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type ActivityRead = Omit<ActivitySavedWay, 'kind' | 'recordedAt'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityRead(
  recorded: Activity['fixes'],
  line: Activity['track'],
  said: Correction[],
): ActivityRead | null {
  const fixes = withRoom(recorded ?? fixesOfLine(line), said)
  const { track, at, jumps } = activityWay(fixes, said)
  if (!track) return null
  const parts = activityParts(fixes, { track, at, jumps }, said)
  return { fixes, moments: momentsOf(fixes, said), track, at, parts, raw: rawOf(fixes) }
}
