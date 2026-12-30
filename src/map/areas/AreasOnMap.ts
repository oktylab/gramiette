import type { Map as Canvas, MapLibreEvent, MapMouseEvent } from 'maplibre-gl'
import type { MapTheme } from '@/config/map'
import { showArea } from '@/map/camera/camera'
import { phoneOn } from '@/map/camera/here'
import type { AreaPin, MapView } from '@/map/mapView'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import { areaAround, isInArea } from '@/page/atlas/offline/area'
import { chosenArea } from '@/page/atlas/offline/pickedAreas'
import { offlineMaps } from '@/page/atlas/offline/OfflineMaps'
import { shownArea } from '@/page/atlas/offline/pickedAreas'
import { haptic } from '@/page/native/device'
import { type Place, placesOf } from '@/rules/activity/line/line'
import { AreaDim } from './AreaDim'
import { AreaPins, type Pinned } from './AreaPins'
import { areaUnder } from './areaUnder'
import { MapTap } from './MapTap'

const GOES_MS = 900

const MIDDLE = 'middle'

type AreaLook = Pick<MapView, 'isEdited' | 'isLive' | 'again' | 'track' | 'covered'>

interface AreaNews {
  pinned: (pins: AreaPin[]) => void
  left: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class AreasOnMap {
  private readonly canvas: Canvas
  private readonly news: AreaNews
  private readonly pins: AreaPins
  private readonly dim: AreaDim
  private readonly tap: MapTap
  private readonly unlisten: (() => void)[]
  private look: AreaLook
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
    const next = [chosen, under].filter((area) => area !== null).filter(({ id }) => !maps.some((map) => map.id === id))
    this.dim.show({ shown: shown ? [shown] : [], whole, begun, next })
  }

  private readonly touch = ({ lngLat }: MapMouseEvent): void => {
    const { lng: lon, lat } = lngLat.wrap()
    const place = { lat, lon }
    const begun = offlineMaps.begunAt(place)
    if (this.look.isEdited || (offlineMaps.has(place) && !begun)) return
    haptic('step')
    chosenArea.tell(begun ?? areaAround(place))
  }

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
  private get own(): Place[] {
    const { isLive, track } = this.look
    const { place } = phoneOn(this.look)
    if (isLive && place) return [place]
    return track ? placesOf(track) : []
  }
}
