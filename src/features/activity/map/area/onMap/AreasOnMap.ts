import type { Map as Canvas, MapMouseEvent } from 'maplibre-gl'
import { chosenArea } from '@/features/activity/map/area/chosenArea'
import { showArea } from '@/features/activity/map/area/showArea'
import { FogLayer } from '@/features/activity/map/fog/FogLayer'
import type { MapView } from '@/features/activity/map/mapView'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { placesOf } from '@/features/activity/map/way/lines/wayLines'
import { reducedMotion } from '@/page/app/look/LessMotion'
import type { FogStyle } from '@/page/map/choices'
import { type Area, areaAround, isInArea } from '@/page/map/offline/area'
import { type OfflineMap, offlineMaps } from '@/page/map/offline/OfflineMaps'
import { shownArea } from '@/page/map/offline/shownArea'
import { haptic } from '@/page/native/haptics'
import { whereabouts } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'
import { AreaEdges, type Edged } from './AreaEdges'
import { type AreaPin, AreaPins } from './AreaPins'
import { MapTap } from './MapTap'
import { missingOnWay } from './missingOnWay'
import { pinsOnMap } from './pinsOnMap'
import { type Town, townsOn } from './townsOn'

// From farther away the middle of the map is no place that somebody means.
const FROM_ZOOM = 7
// px that a pin and its name are high
const PIN_HIGH = 110
const GOES_MS = 900

export type AreaLook = Pick<MapView, 'hasFog' | 'fog' | 'isEdited' | 'isLive' | 'track' | 'covered'>

interface AreaNews {
  pinned: (pins: AreaPin[]) => void
  /** the map went to a place where it would not have gone by itself */
  left: () => void
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What of the map is on the phone, and the way to the rest: pins on the towns in the fog, and the fog itself, which can be
// touched wherever somebody wants to go.
export class AreasOnMap {
  readonly fog: FogLayer
  private readonly canvas: Canvas
  private readonly news: AreaNews
  private readonly pins: AreaPins
  private readonly edges: AreaEdges
  private readonly tap: MapTap
  private readonly unlisten: (() => void)[]
  private look: AreaLook
  private cleared = ''
  // While the map is drawn anew its names cannot be read, and the pins would blink.
  private towns: Town[] = []

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(canvas: Canvas, look: AreaLook, news: AreaNews) {
    this.canvas = canvas
    this.look = look
    this.news = news
    this.pins = new AreaPins(canvas, news.pinned)
    this.edges = new AreaEdges(canvas)
    this.fog = new FogLayer(canvas)
    this.fog.show(this.style)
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
    this.fog.show(this.style)
    this.update()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Into a new style, under the names.
  draw(theme: MapTheme, before: string | undefined): void {
    this.edges.draw(theme, before)
    this.fog.theme = theme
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // While a way is put right nothing lies over the ground.
  private get style(): FogStyle | null {
    const { hasFog, fog, isEdited } = this.look
    return hasFog && !isEdited ? fog : null
  }

  private readonly settle = (): void => {
    this.towns = townsOn(this.canvas)
    this.update()
  }

  private readonly update = (): void => {
    const { maps } = offlineMaps.now()
    const whole = maps.filter(({ isWhole }) => isWhole)
    const begun = maps.filter(({ isWhole }) => !isWhole)
    const chosen = chosenArea.now()
    const next = chosen && !maps.some(({ id }) => id === chosen.id) ? [chosen] : []
    const { towns } = this
    const shown = shownArea.now()
    this.pins.show(this.look.isEdited ? [] : this.pinsNow({ begun, next, towns }), towns)
    this.edges.show(this.look.hasFog ? NO_EDGES : { shown: shown ? [shown] : [], whole, begun, next })
    this.clear(whole, [...begun, ...next])
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private pinsNow({ begun, next, towns }: { begun: OfflineMap[]; next: Area[]; towns: Place[] }): Area[] {
    const { lng: lon, lat } = this.canvas.getCenter().wrap()
    const middle = { lat, lon }
    const { isLive, track } = this.look
    const { place } = whereabouts.now()
    const has = (one: Place): boolean => offlineMaps.has(one)
    return pinsOnMap({
      // somebody who is close sees the one they are in, and not its middle
      begun: begun.map((area) => (isInArea(area, middle) && !this.isSeen(area) ? { ...area, ...middle } : area)),
      meant: [
        ...next,
        ...(isLive && place ? [areaAround(place)] : []),
        ...(track ? missingOnWay(placesOf(track), has) : []),
      ],
      towns,
      middle: this.canvas.getZoom() >= FROM_ZOOM ? middle : null,
      has,
      at: this.at,
      isSeen: this.isSeen,
    })
  }

  private readonly at = ({ lat, lon }: Place): { x: number; y: number } => this.canvas.project([lon, lat])

  private readonly isSeen = (place: Place): boolean => {
    const { x, y } = this.at(place)
    const { clientWidth, clientHeight } = this.canvas.getCanvas()
    const { bottom, right } = this.look.covered
    return x > 0 && x < clientWidth - right && y > PIN_HIGH && y < clientHeight - bottom
  }

  // A finger on a name means the town, and anywhere else the very place.
  private readonly touch = ({ lngLat, point }: MapMouseEvent): void => {
    const { lng: lon, lat } = lngLat.wrap()
    const place = townsOn(this.canvas, point)[0] ?? { lat, lon }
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

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private clear(whole: Area[], begun: Area[]): void {
    const cleared = [...whole, null, ...begun].map((area) => area?.id).join()
    if (cleared === this.cleared) return
    this.cleared = cleared
    this.fog.clear({ whole, begun })
  }
}

// The fog tells it better than a line.
const NO_EDGES: Edged = { shown: [], whole: [], begun: [], next: [] }
