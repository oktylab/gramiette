import type { ActivitySeenThen } from '@/frontend/features/activity/schemas/activitySensors'
import type { ActivityRecorded } from '@/frontend/features/activity/utils/sensors/activitySensed'
import { activityHeadings } from '@/frontend/features/activity/utils/view/activityHeadings'
import { activityHoldLevels } from '@/frontend/features/activity/utils/view/activityHoldLevels'
import type { MapShownWay } from '@/frontend/schemas/map/mapView'
import { activityAlong } from '@/frontend/utils/activity/activityAlong'
import { activityWhole } from '@/frontend/utils/activity/activityWhole'
import { eachSecond } from '@/shared/calculations/activity/line/fixes'
import type { Track } from '@/shared/schemas/activity/activityTrack'
import { ActivityLiveAgain } from './ActivityLiveAgain'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Kept {
  of: ActivityRecorded
  until: number
  live: ActivityLiveAgain
  whole: MapShownWay
  along: ReadonlyMap<number, number>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface ActivityPastSeen extends Pick<ActivitySeenThen, 'again' | 'then'> {
  second: number
  leaps: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityPast {
  private kept: Kept | null = null
  private seen: ActivityPastSeen | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  at(
    recorded: ActivityRecorded,
    track: Track,
    { second, leaps }: { second: number; leaps: number },
  ): ActivityPastSeen | null {
    const { kept, seen } = this
    const isKept = kept?.of === recorded || (recorded.isGrowing && !!kept && second <= kept.until)
    if (isKept && seen?.second === second && seen.leaps === leaps) return seen
    if (!isKept) this.kept = this.keptOf(recorded, track)
    if (!this.kept) return null
    const { live, whole, along } = this.kept
    const then = live.at(second)
    this.seen = { second, leaps, then, again: { here: then.here, second, leaps, along, whole } }
    return this.seen
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private keptOf(recorded: ActivityRecorded, kept: Track): Kept | null {
    const fixes = recorded.fixes.line ? eachSecond(kept) : recorded.fixes
    const { shown: whole } = activityWhole(fixes)
    if (!whole) return null
    const { track, parts } = whole
    const isPointed = recorded.headings.degrees.some((degrees) => degrees !== null)
    const headings = isPointed ? recorded.headings : { t: fixes.t, degrees: activityHeadings(fixes, track) }
    return {
      of: recorded,
      until: fixes.t.at(-1) ?? 0,
      live: new ActivityLiveAgain(fixes, headings),
      whole,
      along: activityHoldLevels(activityAlong(parts), fixes.t.length),
    }
  }
}
