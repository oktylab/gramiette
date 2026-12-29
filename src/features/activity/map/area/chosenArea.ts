import { Listeners } from '@/page/Listeners'
import type { Area } from '@/page/map/offline/area'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The place whose sheet is open: the map opens it, and the button that would start a walk there.
class ChosenArea {
  private area: Area | null = null
  private readonly listeners = new Listeners()
  readonly subscribe = this.listeners.subscribe

  readonly now = (): Area | null => this.area

  readonly choose = (area: Area | null): void => {
    this.area = area
    this.listeners.tell()
  }
}

export const chosenArea = new ChosenArea()
