import type { Map as Canvas, MapLibreEvent, MapMouseEvent } from 'maplibre-gl'
import { MAP_CAMERA } from '@/frontend/config/map/mapCamera'
import type { MapTheme } from '@/frontend/config/map/map'
import { showArea } from '@/frontend/services/map/camera/mapCamera'
import { phoneOn } from '@/frontend/services/map/camera/mapHere'
import type { MapAreaPin, MapView } from '@/frontend/schemas/map/mapView'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { areaAround, isInArea, areaUnder, type MapArea } from '@/frontend/utils/map/mapArea'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { phoneHaptics } from '@/frontend/services/phone/PhoneHaptics'
import { type LinePlace, placesOf } from '@/shared/calculations/activity/line/line'
import { MapAreaDim } from './MapAreaDim'
import { MapAreaPins, type MapPinned } from './MapAreaPins'
import { MapTap } from './MapTap'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type AreaLook = Pick<MapView, 'isEdited' | 'isLive' | 'again' | 'track' | 'covered'>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface AreaNews {
  pinned: (pins: MapAreaPin[]) => void
  left: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapAreas {
  private readonly canvas: Canvas
  private readonly news: AreaNews
  private readonly pins: MapAreaPins
  private readonly dim: MapAreaDim
  private readonly tap: MapTap
  private readonly unlisten: (() => void)[]
  private look: AreaLook
  private isByHand = false
  private named: MapArea | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, look: AreaLook, news: AreaNews) {
    this.canvas = canvas
    this.look = look
    this.news = news
    this.pins = new MapAreaPins(canvas, news.pinned)
    this.dim = new MapAreaDim(canvas)
    this.tap = new MapTap(canvas, this.touch)
    this.unlisten = [
      mapOffline.subscribe(this.update),
      mapPicked.shown.subscribe(this.update),
      mapPicked.chosen.subscribe(this.goThere),
      ...(['move', 'moveend'] as const).map((name) => {
        const heard = canvas.on(name, this.moved)
        return () => heard.unsubscribe()
      }),
    ]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get pinned(): MapAreaPin[] {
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
    this.tap.remove()
    this.pins.remove()
  }

  private readonly moved = ({ originalEvent }: MapLibreEvent): void => {
    if (originalEvent) this.isByHand = true
    this.update()
  }

  private readonly update = (): void => {
    const { maps } = mapOffline.now()
    const whole = maps.filter(({ isWhole }) => isWhole)
    const begun = maps.filter(({ isWhole }) => !isWhole)
    const shown = mapPicked.shown.now()
    if (this.look.isEdited) {
      this.pins.show(new Map())
      return this.dim.show(null)
    }
    const chosen = mapPicked.chosen.now()
    const { lng: lon, lat } = this.canvas.getCenter().wrap()
    const middle = { lat, lon }
    this.named = chosen ?? this.named
    const under = areaUnder({
      middle,
      zoom: this.canvas.getZoom(),
      chosen: this.isByHand ? null : chosen,
      begun,
      named: this.named,
      has: (place) => mapOffline.has(place),
    })
    const others = begun.filter(({ id }) => id !== under?.id)
    const pinned = new Map<string, MapPinned>(others.map((area) => [area.id, { area, at: area }]))
    if (under) pinned.set('middle', { area: under, at: middle })
    this.pins.show(pinned)
    const next = [chosen, under].filter((area) => area !== null).filter(({ id }) => !maps.some((map) => map.id === id))
    this.dim.show({ shown: shown ? [shown] : [], whole, begun, next })
  }

  private readonly touch = ({ lngLat }: MapMouseEvent): void => {
    const { lng: lon, lat } = lngLat.wrap()
    const place = { lat, lon }
    const begun = mapOffline.begunAt(place)
    if (this.look.isEdited || (mapOffline.has(place) && !begun)) return
    phoneHaptics.feel('step')
    mapPicked.chosen.tell(begun ?? areaAround(place))
  }

  private readonly goThere = (): void => {
    this.isByHand = false
    const area = mapPicked.chosen.now()
    this.update()
    if (!area) return
    if (!this.own.some((one) => isInArea(area, one))) this.news.left()
    showArea(this.canvas, area, { ...this.look.covered, left: 0 }, reducedMotion() ? 0 : MAP_CAMERA.areaMs)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get own(): LinePlace[] {
    const { isLive, track } = this.look
    const { place } = phoneOn(this.look)
    if (isLive && place) return [place]
    return track ? placesOf(track) : []
  }
}
