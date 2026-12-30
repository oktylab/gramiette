import { Listeners } from '@/page/Listeners'
import type { Area } from './area'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The downloaded place that somebody asked to see: the map goes there and outlines it, until it goes back to the dot or closes.
class ShownArea {
  private area: Area | null = null
  private readonly listeners = new Listeners()
  readonly subscribe = this.listeners.subscribe

  readonly now = (): Area | null => this.area

  readonly show = (area: Area | null): void => {
    if (area === this.area) return
    this.area = area
    this.listeners.tell()
  }
}

export const shownArea = new ShownArea()
