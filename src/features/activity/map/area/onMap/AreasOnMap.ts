import type { Map as Canvas, MapLibreEvent, MapMouseEvent } from 'maplibre-gl'
import { chosenArea } from '@/features/activity/map/area/chosenArea'
import { showArea } from '@/features/activity/map/area/showArea'
import type { MapView } from '@/features/activity/map/mapView'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { placesOf } from '@/features/activity/map/way/lines/wayLines'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { areaAround, isInArea } from '@/page/map/offline/area'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { shownArea } from '@/page/map/offline/shownArea'
import { haptic } from '@/page/native/haptics'
import { phoneOn } from '@/features/activity/map/here/hereOn'
import type { Place } from '@/rules/activity/distance'
import { AreaDim } from './AreaDim'
import { type AreaPin, AreaPins, type Pinned } from './AreaPins'
import { areaUnder } from './areaUnder'
import { MapTap } from './MapTap'

const GOES_MS = 900
// The pin in the middle stays the same one while the map moves under it.
const MIDDLE = 'middle'

export type AreaLook = Pick<MapView, 'isEdited' | 'isLive' | 'again' | 'track' | 'covered'>

interface AreaNews {
  pinned: (pins: AreaPin[]) => void
  /** the map went to a place where it would not have gone by itself */
  left: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What of the map is on the phone, and the way to the rest: a pin in the middle, which means the land that lies under it,
// wherever the map is moved. A touch on the land brings it there.
export class AreasOnMap {
  private readonly canvas: Canvas
  private readonly news: AreaNews
  private readonly pins: AreaPins
  private readonly dim: AreaDim
  private readonly tap: MapTap
  private readonly unlisten: (() => void)[]
  private look: AreaLook
  // A finger moved the map since it went to the chosen place, which holds the pin only on the way there.
  private isByHand = false

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, look: AreaLook, news: AreaNews) {
    this.canvas = canvas
    this.look = look
    this.news = news
    this.pins = new AreaPins(canvas, news.pinned)
    this.dim = new AreaDim(canvas)
    this.tap = new MapTap(canvas, this.touch)
    this.unlisten = [
      offlineMaps.subscribe(this.update),
      shownArea.subscribe(this.update),
      chosenArea.subscribe(this.goThere),
    ]
    for (const name of ['move', 'moveend'] as const) canvas.on(name, this.moved)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get pinned(): AreaPin[] {
    return this.pins.now()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(look: AreaLook): void {
    this.look = look
    this.update()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Into a new style, under the names.
  draw(theme: MapTheme, before: string | undefined): void {
    this.dim.draw(theme, before)
    this.update()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    for (const stop of this.unlisten) stop()
    for (const name of ['move', 'moveend'] as const) this.canvas.off(name, this.moved)
    this.tap.remove()
    this.pins.remove()
  }

  private readonly moved = ({ originalEvent }: MapLibreEvent): void => {
    if (originalEvent) this.isByHand = true
    this.update()
  }

  private readonly update = (): void => {
    const { maps } = offlineMaps.now()
    const whole = maps.filter(({ isWhole }) => isWhole)
    const begun = maps.filter(({ isWhole }) => !isWhole)
    const shown = shownArea.now()
    // while a way is put right nothing lies over the ground
    if (this.look.isEdited) {
      this.pins.show(new Map())
      return this.dim.show(null)
    }
    const chosen = chosenArea.now()
    const { lng: lon, lat } = this.canvas.getCenter().wrap()
    const middle = { lat, lon }
    const under = areaUnder({
      middle,
      zoom: this.canvas.getZoom(),
      chosen: this.isByHand ? null : chosen,
      begun,
      has: (place) => offlineMaps.has(place),
    })
    const others = begun.filter(({ id }) => id !== under?.id)
    const pinned = new Map<string, Pinned>(others.map((area) => [area.id, { area, at: area }]))
    if (under) pinned.set(MIDDLE, { area: under, at: middle })
    this.pins.show(pinned)
    // the one whose card is open stays lit, wherever the pin goes
    const next = [chosen, under].filter((area) => area !== null).filter(({ id }) => !maps.some((map) => map.id === id))
    this.dim.show({ shown: shown ? [shown] : [], whole, begun, next })
  }

  private readonly touch = ({ lngLat }: MapMouseEvent): void => {
    const { lng: lon, lat } = lngLat.wrap()
    const place = { lat, lon }
    const begun = offlineMaps.begunAt(place)
    if (this.look.isEdited || (offlineMaps.has(place) && !begun)) return
    haptic('step')
    chosenArea.choose(begun ?? areaAround(place))
  }

  // So near that all of it is seen that would come.
  private readonly goThere = (): void => {
    this.isByHand = false
    const area = chosenArea.now()
    this.update()
    if (!area) return
    if (!this.own.some((one) => isInArea(area, one))) this.news.left()
    showArea(this.canvas, area, { ...this.look.covered, left: 0 }, reducedMotion() ? 0 : GOES_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What the map keeps in sight by itself: somebody on their way, or a saved one.
  private get own(): Place[] {
    const { isLive, track } = this.look
    const { place } = phoneOn(this.look)
    if (isLive && place) return [place]
    return track ? placesOf(track) : []
  }
}
