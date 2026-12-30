import type { Fixes } from '@/domain/activity'
import { HeldLine } from '@/rules/activity/smooth/HeldLine'
import { type Way, wayOf } from '@/rules/activity/wayOf'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way that goes on, for its screen and for the pill on all others: both show the same line, and it is worked out once.
class LiveWays {
  private id: string | null = null
  private line = new HeldLine()
  private read: { fixes: Fixes; way: Way } | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  of(id: string, fixes: Fixes): Way {
    if (id !== this.id) Object.assign(this, { id, line: new HeldLine(), read: null })
    if (this.read?.fixes !== fixes) this.read = { fixes, way: wayOf(fixes, [], this.line) }
    return this.read.way
  }
}

export const liveWays = new LiveWays()
