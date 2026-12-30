import type { MapNews, MapView } from './mapView'
import { WayMap } from './WayMap'

// How long the map of a screen that closed waits for the next one. Making it takes seconds, and keeping it only memory.
const WAITS_MS = 5 * 60_000

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The next screen goes on with the map of the last one: from Start to the walk and on to its page nothing blinks, and no
// street is loaded twice.
class HeldMap {
  private map: WayMap | null = null
  private sheet: HTMLElement | null = null
  // Set while no screen shows it.
  private leaving: ReturnType<typeof setTimeout> | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  hold(box: HTMLElement, view: MapView, news: MapNews): WayMap {
    if (this.leaving) clearTimeout(this.leaving)
    this.leaving = null
    if (this.map && this.sheet) {
      box.append(this.sheet)
      this.map.goOn(view, news)
      return this.map
    }
    this.sheet = document.createElement('div')
    this.sheet.className = 'act-map'
    box.append(this.sheet)
    this.map = new WayMap(this.sheet, view, news)
    return this.map
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  leave(): void {
    this.map?.rest()
    this.leaving = setTimeout(() => {
      this.map?.remove()
      this.map = null
      this.sheet = null
    }, WAITS_MS)
  }
}

export const heldMap = new HeldMap()
