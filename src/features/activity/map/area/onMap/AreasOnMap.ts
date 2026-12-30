import type { Map as Canvas, MapMouseEvent } from 'maplibre-gl'
import { chosenArea } from '@/features/activity/map/area/chosenArea'
import { showArea } from '@/features/activity/map/area/showArea'
import type { MapView } from '@/features/activity/map/mapView'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { placesOf } from '@/features/activity/map/way/lines/wayLines'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { type Area, areaAround, isInArea } from '@/page/map/offline/area'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { shownArea } from '@/page/map/offline/shownArea'
import { haptic } from '@/page/native/haptics'
import { whereabouts } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'
import { AreaDim } from './AreaDim'
import { type AreaPin, AreaPins } from './AreaPins'
import { KnownTowns } from './KnownTowns'
import { MapTap } from './MapTap'
import { missingOnWay } from './missingOnWay'
import { pinsOnMap } from './pinsOnMap'
import { townsOn } from './townsOn'

const GOES_MS = 900

export type AreaLook = Pick<MapView, 'isEdited' | 'isLive' | 'track' | 'covered'>

interface AreaNews {
  pinned: (pins: AreaPin[]) => void
  /** the map went to a place where it would not have gone by itself */
  left: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What of the map is on the phone, and the way to the rest: pins on the towns that are not, and the dimmed land around
// them, which can be touched wherever somebody wants to go.
export class AreasOnMap {
  private readonly canvas: Canvas
  private readonly news: AreaNews
  private readonly pins: AreaPins
  private readonly dim: AreaDim
  private readonly tap: MapTap
  private readonly unlisten: (() => void)[]
  private look: AreaLook
  private readonly towns = new KnownTowns()
  // The names that the map shows.
  private written: string[] = []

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
    canvas.on('idle', this.settle)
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
    this.canvas.off('idle', this.settle)
    this.tap.remove()
    this.pins.remove()
  }

  // Only once it stands still: while it is drawn, its names come and go.
  private readonly settle = (): void => {
    const read = townsOn(this.canvas)
    const bounds = this.canvas.getBounds()
    this.written = read.map(({ name }) => name)
    this.towns.see(read, {
      zoom: this.canvas.getZoom(),
      edges: [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()],
    })
    this.update()
  }

  private readonly update = (): void => {
    const { maps } = offlineMaps.now()
    const whole = maps.filter(({ isWhole }) => isWhole)
    const begun = maps.filter(({ isWhole }) => !isWhole)
    const chosen = chosenArea.now()
    const next = chosen && !maps.some(({ id }) => id === chosen.id) ? [chosen] : []
    const towns = this.towns.toPin(this.hasPin)
    const shown = shownArea.now()
    const { has, hasPin, at } = this
    const { isEdited } = this.look
    // while a way is put right nothing lies over the ground
    const pins = isEdited ? [] : pinsOnMap({ begun, meant: [...next, ...this.meant], towns, has, hasPin, at })
    this.pins.show(pins, towns, this.written)
    this.dim.show(isEdited ? null : { shown: shown ? [shown] : [], whole, begun, next })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Where somebody is, or what their way leads over.
  private get meant(): Area[] {
    const { isLive, track } = this.look
    const { place } = whereabouts.now()
    return [...(isLive && place ? [areaAround(place)] : []), ...(track ? missingOnWay(placesOf(track), this.has) : [])]
  }

  private readonly has = (place: Place): boolean => offlineMaps.has(place)

  private readonly hasPin = (place: Place): boolean => this.pins.has(areaAround(place).id)

  private readonly at = ({ lat, lon }: Place): { x: number; y: number } => this.canvas.project([lon, lat])

  // A finger on a name means the town, and anywhere else the very place.
  private readonly touch = ({ lngLat, point }: MapMouseEvent): void => {
    const { lng: lon, lat } = lngLat.wrap()
    const [town] = townsOn(this.canvas, point)
    const place = town ? this.towns.asKnown(town) : { lat, lon }
    const begun = offlineMaps.begunAt(place)
    if (this.look.isEdited || (offlineMaps.has(place) && !begun)) return
    haptic('step')
    chosenArea.choose(begun ?? areaAround(place))
  }

  // So near that all of it is seen that would come.
  private readonly goThere = (): void => {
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
    const { place } = whereabouts.now()
    if (isLive && place) return [place]
    return track ? placesOf(track) : []
  }
}
