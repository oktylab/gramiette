import { LIVE } from '@/shared/config/activity/activity'
import type { ActivityMoment, ActivityNow } from './activityNow'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Seen {
  now: number
  metres: number
  places: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class ActivitySteady {
  private seen: Seen[] = []
  private shown = 0
  private isHeld = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  of(live: ActivityNow, t: number[], { now, goesSince }: ActivityMoment): Pick<ActivityNow, 'metres' | 'unsureM'> {
    const metres = live.metres + live.unsureM
    const isOneLook = this.goesOn(t, now)
    this.seen = [...(isOneLook ? this.seen : []), { now, metres, places: t.length }].filter(
      (one) => one.now >= now - LIVE.shownAfter,
    )
    const isOpen = live.unsureM > 0 || live.motion === 'unsure' || live.motion === 'lost'
    const isHeld = isOneLook && goesSince !== null && (isOpen || (this.isHeld && metres < this.shown))
    const sure = Math.min(...this.seen.map((one) => one.metres))
    this.shown = isHeld ? Math.max(this.shown, sure) : metres
    this.isHeld = isHeld
    if (this.shown === metres) return live
    const known = isOpen && !live.isAllGuessed ? Math.min(live.metres, this.shown) : this.shown
    return { metres: known, unsureM: this.shown - known }
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private goesOn(t: number[], now: number): boolean {
    const last = this.seen.at(-1)
    if (!last || now < last.now || now - last.now >= LIVE.shownAfter) return false
    return (t[last.places] ?? now) > now - LIVE.shownAfter
  }
}
