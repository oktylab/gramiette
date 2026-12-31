import type { Fixes } from '@/shared/schemas/activity/activityTrack'
import type { ActivityShown } from '@/frontend/config/activity'
import { drawnLive, type ActivityDrawnLive } from '@/frontend/features/activity/utils/view/activityDrawnLive'
import type { RecorderWhereabout } from '@/frontend/services/recorder/RecorderWhereabouts'
import { fixesUntil } from '@/shared/calculations/activity/line/fixes'
import { type ActivityLive, activityLiveWay } from '@/frontend/utils/activity/activityLiveWay'
import { HeldLine } from '@/shared/calculations/activity/smooth/HeldLine'
import { type ActivityWay, activityWay } from '@/shared/calculations/activity/way/way'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Then extends ActivityDrawnLive {
  motion: ActivityShown
  live: ActivityLive
  here: RecorderWhereabout
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Read extends ActivityDrawnLive {
  fixes: Fixes
  line: ActivityWay
  isPaused: boolean
  here: RecorderWhereabout
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivityLiveAgain {
  private readonly fixes: Fixes
  private held = new HeldLine()
  private read: Read | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(fixes: Fixes) {
    this.fixes = fixes
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  at(second: number): Then {
    const { line, fixes, isPaused, here, way, unsure } = this.readAt(second)
    const live = activityLiveWay(fixes, line, second, isPaused)
    return { way, unsure, here, live, motion: isPaused ? 'paused' : live.motion }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private readAt(second: number): Read {
    const { read } = this
    const fixes = fixesUntil(this.fixes, second)
    const count = fixes.t.length
    const isPaused = this.fixes.after.includes(count)
    const before = read?.fixes.t.length ?? 0
    if (read && before === count && read.isPaused === isPaused) return read
    if (count < before) this.held = new HeldLine()
    const line = activityWay(fixes, [], this.held)
    const [lat = 0, lon = 0, acc = null] = [fixes.lat.at(-1), fixes.lon.at(-1), fixes.acc.at(-1)]
    const heading = fixes.heading?.findLast((degrees) => degrees !== null) ?? null
    const here = { place: { lat, lon }, acc, heading, isOff: false }
    this.read = { fixes, line, isPaused, here, ...drawnLive(fixes, line, isPaused) }
    return this.read
  }
}
