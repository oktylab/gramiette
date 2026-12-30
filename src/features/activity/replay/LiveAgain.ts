import type { Shown } from '@/components/activity/motion/looks'
import type { Fixes } from '@/domain/activity'
import { drawnLive, type DrawnLive } from '@/features/activity/card/drawnLive'
import type { Whereabout } from '@/page/recording/Whereabouts'
import { fixesUntil } from '@/rules/activity/line/fixes'
import { type Live, liveWay } from '@/rules/activity/liveWay'
import { HeldLine } from '@/rules/activity/smooth/HeldLine'
import { type Way, wayOf } from '@/rules/activity/way/wayOf'

interface Then extends DrawnLive {
  motion: Shown
  live: Live
  here: Whereabout
}

interface Read extends DrawnLive {
  fixes: Fixes
  line: Way
  isPaused: boolean
  here: Whereabout
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class LiveAgain {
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
    const live = liveWay(fixes, line, second, isPaused)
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
    const line = wayOf(fixes, [], this.held)
    const [lat = 0, lon = 0, acc = null] = [fixes.lat.at(-1), fixes.lon.at(-1), fixes.acc.at(-1)]
    const heading = fixes.heading?.findLast((degrees) => degrees !== null) ?? null
    const here = { place: { lat, lon }, acc, heading, isOff: false }
    this.read = { fixes, line, isPaused, here, ...drawnLive(fixes, line, isPaused) }
    return this.read
  }
}
