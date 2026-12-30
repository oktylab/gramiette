import { Map as Canvas, type PaddingOptions } from 'maplibre-gl'
import './library'
import { MAP_ZOOM } from '@/config/map'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { offlineMaps } from '@/page/map/offline/OfflineMaps'
import { shownArea } from '@/page/map/offline/shownArea'
import { whereabouts } from '@/page/recording/Whereabouts'
import { AreasOnMap } from './area/onMap/AreasOnMap'
import { zoomAt } from './area/areaZoom'
import { noteError } from './area/noteError'
import { onMapsChange } from './area/onMapsChange'
import { showArea } from './area/showArea'
import { isChanged, setLens } from './fine/tuneMap'
import { Tuning } from './fine/Tuning'
import { drawFiner } from '@/features/activity/map/style/groundSharpness'
import { HouseLayer } from './houses/HouseLayer'
import { FIRST_NAME } from '@/features/activity/map/style/mapNames'
import { mapStyle } from '@/features/activity/map/style/mapStyle'
import { type Hand, leanOf, type MapNews, type MapView, pointOf, type Touched } from './mapView'
import { firstLook } from './firstLook'
import { Cover } from './over/Cover'
import { WayDrawing } from './way/WayDrawing'
import { WayFinger } from './way/points/WayFinger'
import { GroundLayer } from './way/ground/GroundLayer'
import { isElsewhere } from './view/isElsewhere'
import { PageHold } from './view/PageHold'
import { showWay } from './view/showWay'
import { FOLLOWS_PX, LOOKS, MOVE_MS, PANEL_MS } from './WayMap.const'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The map under a way. It gets everything it shows at once and works out what changed.
export class WayMap {
  private readonly canvas: Canvas
  private news: MapNews
  private view: MapView
  private hand: Hand = 'off'
  private isHeld = false
  private isPlaced = false
  // It was asked for with a tap, so it moves also when all can be seen.
  private isComing = false
  private readonly page: PageHold
  private readonly tuning: Tuning
  private readonly cover: Cover
  private readonly drawing: WayDrawing
  private readonly houses: HouseLayer
  private readonly ground: GroundLayer
  private readonly areas: AreasOnMap
  private readonly finger: WayFinger
  private unfollow: (() => void) | null = null
  private readonly unlisten: () => void

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(container: HTMLElement, view: MapView, news: MapNews) {
    this.view = view
    this.news = news
    this.canvas = new Canvas({ container, ...firstLook(view) })
    setLens(this.canvas, view)
    this.page = new PageHold(this.canvas)
    this.tuning = new Tuning(this.canvas, view)
    this.cover = new Cover(this.canvas)
    this.drawing = new WayDrawing(this.canvas, view)
    this.houses = new HouseLayer(this.canvas)
    this.ground = new GroundLayer(this.canvas, this.drawing.way)
    this.houses.tune(view.fine)
    this.areas = new AreasOnMap(this.canvas, view, {
      pinned: (pins) => this.news.pinned(pins),
      left: () => this.setHand('away'),
    })
    this.canvas.on('style.load', this.addOurs)
    this.canvas.on('error', noteError)
    this.canvas.on('dragstart', this.drag)
    this.finger = new WayFinger(this.canvas, this.drawing, () => this.view.touch)
    for (const name of ['rotatestart', 'pitchstart'] as const) this.canvas.on(name, this.turn)
    for (const name of ['touchstart', 'touchend', 'touchcancel'] as const) this.canvas.on(name, this.hold)
    this.unlisten = onMapsChange(this.noteMaps)
    this.listen(view.isLive)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(view: MapView): void {
    const before = this.view
    this.view = view
    this.listen(view.isLive)
    if (view.isLive !== before.isLive) this.setHand('off')
    if (view.fine !== before.fine) this.houses.tune(view.fine)
    const isOther = LOOKS.some((key) => view[key] !== before[key])
    if (isOther || isChanged(before.fine, view.fine, 'groundSharpness')) this.restyle()
    this.tuning.show(view)
    this.areas.show(view)
    this.drawing.show(view)
    const isGoing = isElsewhere(before, view)
    // another line, or the map set another way: what a finger did before is over
    if (isGoing && !(view.isLive && view.is3d === before.is3d) && view.at === before.at) this.setHand('off')
    const isPanel = view.covered.bottom !== before.covered.bottom || view.covered.right !== before.covered.right
    if (isPanel || !this.isPlaced || view.isLive !== before.isLive || isGoing) this.place(isPanel ? PANEL_MS : MOVE_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // On the next screen.
  goOn(view: MapView, news: MapNews): void {
    this.page.open()
    this.news = news
    this.isPlaced &&= !shownArea.now()
    news.moved(this.hand !== 'off')
    news.pinned(this.areas.pinned)
    this.show(view)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Between two screens nobody asks where the phone is, and nobody sees the map.
  rest(): void {
    shownArea.show(null)
    this.listen(false)
    this.page.close()
  }

  // Back to the dot and as near as at first, or to the whole way. North is up again.
  readonly comeBack = (): void => {
    this.isComing = true
    const { place } = whereabouts.now()
    const zoom = this.canvas.getZoom()
    shownArea.show(null)
    this.setHand('off')
    const near = place ? zoomAt(place) : MAP_ZOOM.here
    this.place(MOVE_MS, place && !offlineMaps.has(place) ? near : Math.max(near, zoom))
    this.isComing = false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    this.listen(false)
    this.unlisten()
    this.finger.remove()
    this.drawing.remove()
    this.areas.remove()
    this.canvas.remove()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private listen(isLive: boolean): void {
    if (isLive === !!this.unfollow) return
    this.unfollow?.()
    this.unfollow = isLive ? whereabouts.subscribe(this.follow) : null
  }

  private readonly follow = (): void => {
    const { place } = whereabouts.now()
    this.drawing.notice()
    if (!place || this.hand === 'sent' || this.canvas.isMoving()) return
    const { x, y } = this.canvas.project(pointOf(place))
    const middle = this.canvas.project(this.canvas.getCenter())
    const isAway = Math.hypot(x - middle.x, y - middle.y) > FOLLOWS_PX
    if (!this.isPlaced || isAway) this.place(MOVE_MS)
  }

  // Two fingers that turn the map also move it a little, and still want to stay with the dot.
  private readonly drag = ({ originalEvent }: Touched): void => {
    const isTwo = originalEvent instanceof TouchEvent && originalEvent.touches.length > 1
    if (!isTwo || !this.view.isLive) this.setHand('away')
    else if (this.hand === 'off') this.setHand('turned')
  }

  private readonly turn = ({ originalEvent }: Touched): void => {
    if (originalEvent && this.hand === 'off') this.setHand('turned')
  }

  // The map follows nobody while a finger is on it.
  private readonly hold = ({ originalEvent }: { originalEvent: TouchEvent }): void => {
    this.isHeld = originalEvent.touches.length > 0
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private setHand(hand: Hand): void {
    const was = this.hand
    this.hand = hand
    if ((was === 'off') !== (hand === 'off')) this.news.moved(hand !== 'off')
  }

  private readonly addOurs = (): void => {
    this.addLayers()
    this.tuning.end(this.view)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private addLayers(): void {
    const { is3d, hasNames, hasHouses, theme, fine } = this.view
    const names = hasNames ? FIRST_NAME : undefined
    this.areas.draw(theme, names)
    const { houses, ground } = this
    const { fog } = this.areas
    if (!is3d) return void this.canvas.addLayer(fog, names)
    drawFiner(this.canvas, fine.groundSharpness)
    this.houses.theme = theme
    for (const layer of [...(hasHouses ? [houses.shade, houses] : []), fog, ground]) this.canvas.addLayer(layer, names)
  }

  // One is there now, or gone: what could not be drawn is asked for again, and somebody who waited is brought close.
  private readonly noteMaps = (): void => {
    this.houses.stock.askAgain()
    this.restyle()
    if (this.hand === 'off' && !this.view.isEdited) void this.canvas.once('style.load').then(this.comeBack)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The place that was asked for, the dot while something goes on, or else the whole way. How a finger turned it stays.
  private place(ms: number, near?: number): void {
    const duration = reducedMotion() || !this.isPlaced ? 0 : ms
    const padding: PaddingOptions = { ...this.view.covered, left: 0 }
    const isAsked = this.isComing || !this.isPlaced
    const area = shownArea.now()
    if (area && !this.isPlaced) this.setHand('sent')
    if (area && this.hand === 'sent') {
      this.isPlaced = true
      showArea(this.canvas, area, padding, duration)
    } else if (this.view.isLive) this.placeHere(padding, duration, near)
    else if (this.hand === 'off' && showWay(this.canvas, this.view, { duration, isAsked })) this.isPlaced = true
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private placeHere(padding: PaddingOptions, duration: number, near?: number): void {
    const { place } = whereabouts.now()
    if (!place || this.hand === 'away' || this.isHeld) return
    const zoom = near ?? (this.isPlaced ? this.canvas.getZoom() : zoomAt(place))
    this.isPlaced = true
    const turned = this.hand === 'off' && { pitch: leanOf(this.view), bearing: 0 }
    this.canvas.easeTo({ center: pointOf(place), zoom, padding, duration, ...turned })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Behind a picture of how it was.
  private restyle(): void {
    const { canvas } = this
    this.cover.hold(() => !!canvas.isStyleLoaded() && canvas.areTilesLoaded())
    this.tuning.begin(this.view)
    canvas.setStyle(mapStyle(this.view), { diff: false })
  }
}
