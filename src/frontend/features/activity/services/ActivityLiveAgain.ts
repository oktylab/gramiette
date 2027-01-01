import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type { Headings } from '@/shared/schemas/activity/recordings'
import type { ActivityShown } from '@/frontend/config/activity'
import { activityHeardPlaces } from '@/frontend/features/activity/utils/sensors/activityHeardPlaces'
import { drawnLive, type ActivityDrawnLive } from '@/frontend/features/activity/utils/view/activityDrawnLive'
import type { RecorderHeard, RecorderWhereabout } from '@/frontend/services/recorder/RecorderWhereabouts'
import { activityFreshPlaces } from '@/frontend/utils/activity/activityFreshPlaces'
import { ActivityEngine } from '@/frontend/utils/activity/ActivityEngine'
import type { ActivityNow } from '@/frontend/utils/activity/activityNow'
import type { ActivityPath } from '@/frontend/utils/activity/activityPath'
import { fixesUntil } from '@/shared/calculations/activity/line/fixes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Then extends ActivityDrawnLive {
  motion: ActivityShown
  live: ActivityNow
  here: RecorderWhereabout
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Read {
  fixes: Fixes
  isPaused: boolean
  here: RecorderWhereabout
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityLiveAgain {
  private readonly fixes: Fixes
  private readonly headings: Headings
  private readonly places: RecorderHeard[]
  private readonly engine = new ActivityEngine()
  private read: Read | null = null
  private drawn: { path: ActivityPath; motion: ActivityShown; is: ActivityDrawnLive } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(fixes: Fixes, headings: Headings) {
    this.fixes = fixes
    this.headings = headings
    this.places = activityHeardPlaces(fixes)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  at(second: number): Then {
    const { fixes, isPaused, here } = this.readAt(second)
    const goesSince = isPaused ? null : (fixes.t[fixes.after.at(-1) ?? 0] ?? 0)
    const { path, ...live } = this.engine.at(fixes, { now: second, goesSince, clock: second })
    const motion = isPaused ? 'paused' : live.motion
    if (this.drawn?.path !== path || this.drawn.motion !== motion)
      this.drawn = { path, motion, is: drawnLive(path, { motion, acc: live.acc }) }
    return { ...this.drawn.is, here: { ...here, heard: activityFreshPlaces(this.places, second) }, live, motion }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private readAt(second: number): Read {
    const { read } = this
    const until = fixesUntil(this.fixes, second)
    const count = until.t.length
    const isPaused = this.fixes.after.includes(count)
    const heading = this.headingAt(second)
    const isSame = read?.fixes.t.length === count && read.isPaused === isPaused
    if (isSame && read.here.heading === heading) return read
    const fixes = isSame ? read.fixes : until
    const [lat = 0, lon = 0, acc = null] = [fixes.lat.at(-1), fixes.lon.at(-1), fixes.acc.at(-1)]
    this.read = { fixes, isPaused, here: { place: { lat, lon }, acc, heading, isOff: false, heard: [] } }
    return this.read
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private headingAt(second: number): number | null {
    const { t, degrees } = this.headings
    return degrees.findLast((one, i) => one !== null && (t[i] ?? 0) <= second) ?? degrees[0] ?? null
  }
}
