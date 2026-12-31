import type { Track } from '@/shared/schemas/activity/activityTrack'
import type { Activity } from '@/shared/schemas/activity/activities'
import { eachSecond } from '@/shared/calculations/activity/line/fixes'
import { activityHeadings } from '@/frontend/features/activity/utils/view/activityHeadings'
import { activityAlong } from '@/frontend/utils/activity/activityAlong'
import type { ActivityPart } from '@/frontend/schemas/activityParts'
import { activityParts } from '@/frontend/features/activity/utils/parts/activityParts'
import { activityWay } from '@/shared/calculations/activity/way/way'
import { ActivityLiveAgain } from './ActivityLiveAgain'
import { ActivityPlaying } from './ActivityPlaying'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityRun {
  playing: ActivityPlaying
  live: ActivityLiveAgain
  track: Track
  parts: ActivityPart[]
  along: ReadonlyMap<number, number>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function activityRun({ fixes, track: kept }: Pick<Activity, 'fixes' | 'track'>): ActivityRun | null {
  const recorded = fixes && !fixes.line ? fixes : eachSecond(kept)
  const way = activityWay(recorded)
  const { track } = way
  if (!track) return null
  const parts = activityParts(recorded, { ...way, track })
  const known = activityAlong(parts)
  const isPointed = recorded.heading?.some((degrees) => degrees !== null)
  let last = 0
  return {
    playing: new ActivityPlaying(recorded.t[0] ?? 0, recorded.t.at(-1) ?? 0),
    live: new ActivityLiveAgain(isPointed ? recorded : { ...recorded, heading: activityHeadings(recorded, track) }),
    track,
    parts,
    along: new Map(recorded.t.map((_, i) => [i, (last = known.get(i) ?? last)])),
  }
}
