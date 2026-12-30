import { Map as Canvas, type PaddingOptions } from 'maplibre-gl'
import './library'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { shownArea } from '@/page/map/offline/shownArea'
import { whereabouts } from '@/page/recording/Whereabouts'
import { AreasOnMap } from './area/onMap/AreasOnMap'
import { zoomAt } from './area/areaZoom'
import { noteError } from './area/noteError'
import { onMapsChange } from './area/onMapsChange'
import { showArea } from './area/showArea'
import { setLens } from './fine/tuneMap'
import { Tuning } from './fine/Tuning'
import { HouseLayer } from './houses/HouseLayer'
import { mapStyle } from '@/features/activity/map/style/mapStyle'
import { leanOf, type MapNews, type MapView, pointOf } from './mapView'
import { hereOn, isPointing, phoneOn } from './here/hereOn'
import { GoingAlong } from './view/GoingAlong'
import { MapHand } from './view/MapHand'
import type { Shown } from './way/Glide'
import { firstLook } from './firstLook'
import { Cover } from './over/Cover'
import { WayDrawing } from './way/WayDrawing'
import { WayFinger } from './way/points/WayFinger'
import { GroundLayer } from './way/ground/GroundLayer'
import { addLayers } from './view/addLayers'
import { isCovered } from './view/isCovered'
import { isElsewhere } from './view/isElsewhere'
import { isRestyled } from './view/isRestyled'
import { PageHold } from './view/PageHold'
import { showWay } from './view/showWay'
import { zoomBack } from './view/zoomBack'
import { MOVE_MS, PANEL_MS } from './WayMap.const'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The map under a way. It gets everything it shows at once and works out what changed.
export class WayMap {
  private readonly canvas: Canvas
  private news: MapNews
  private view: MapView
  private readonly hand: MapHand
  private readonly going: GoingAlong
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
    this.hand = new MapHand(
      this.canvas,
      () => this.view.isLive,
      (hand) => this.news.moved(hand),
    )
    this.going = new GoingAlong(this.canvas)
    this.page = new PageHold(this.canvas)
    this.tuning = new Tuning(this.canvas, view)
    this.cover = new Cover(this.canvas)
    this.drawing = new WayDrawing(this.canvas, view, this.goAlong)
    this.houses = new HouseLayer(this.canvas)
    this.ground = new GroundLayer(this.canvas, this.drawing.way)
    this.houses.tune(view.fine)
    this.areas = new AreasOnMap(this.canvas, view, {
      pinned: (pins) => this.news.pinned(pins),
      left: () => this.hand.set('away'),
    })
    this.canvas.on('style.load', this.addOurs)
    this.canvas.on('error', noteError)
    this.finger = new WayFinger(this.canvas, this.drawing, () => this.view.touch)
    this.unlisten = onMapsChange(this.noteMaps)
    this.listen(view)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(view: MapView): void {
    const before = this.view
    this.view = view
    this.listen(view)
    if (view.fine !== before.fine) this.houses.tune(view.fine)
    if (isRestyled(before, view)) this.restyle()
    this.tuning.show(view)
    this.areas.show(view)
    this.drawing.show(view)
    const isGoing = isElsewhere(before, view)
    // another line, or the map set another way: what a finger did before is over
    const isOther = view.isLive !== before.isLive
    if (isGoing && (isOther || (view.at === before.at && this.hand.now !== 'ahead'))) this.hand.set('off')
    const isPanel = isCovered(before, view)
    if (view.again && !before.again) this.comeBack('off')
    else if (isPanel || !this.isPlaced || isGoing) this.place(isPanel ? PANEL_MS : MOVE_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Made before anybody asked for it. Where the phone is, nobody asks yet.
  waitAhead(): void {
    this.listen(null)
    this.place(0)
    this.page.closeOnceDrawn()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // On the next screen.
  goOn(view: MapView, news: MapNews): void {
    const wasSeen = this.page.open()
    // one that nobody has seen goes to its place at once
    this.isPlaced &&= wasSeen && !shownArea.now()
    this.news = news
    news.moved(this.hand.now)
    news.pinned(this.areas.pinned)
    this.show(view)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Between two screens nobody asks where the phone is, and nobody sees the map.
  rest(): void {
    shownArea.show(null)
    this.listen(null)
    this.page.close()
  }

  // Back to the dot and as near as at first, or to the whole way. North is up again. Once it is there, the next tap turns it
  // with the phone.
  readonly tap = (): void => this.comeBack(this.hand.now === 'off' && isPointing(this.view) ? 'ahead' : 'off')

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    this.listen(null)
    this.unlisten()
    this.finger.remove()
    this.drawing.remove()
    this.areas.remove()
    this.canvas.remove()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private comeBack(hand: 'off' | 'ahead'): void {
    this.isComing = true
    const zoom = zoomBack(hereOn(this.view), this.view, this.canvas.getZoom())
    shownArea.show(null)
    this.hand.set(hand)
    this.place(MOVE_MS, zoom)
    this.isComing = false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Where the phone is matters only while somebody goes now.
  private listen(view: MapView | null): void {
    const isLive = !!view?.isLive && !view.again
    if (isLive === !!this.unfollow) return
    this.unfollow?.()
    this.unfollow = isLive ? whereabouts.subscribe(this.follow) : null
  }

  private readonly follow = (): void => {
    this.drawing.notice()
    if (!this.isPlaced) this.place(MOVE_MS)
  }

  private readonly goAlong = ({ place, heading }: Shown): boolean => {
    const isFree = this.isPlaced && this.hand.isWithDot && !this.canvas.isMoving()
    if (!place || !this.view.isLive || !isFree) return false
    return this.going.to(place, this.hand.now === 'ahead' ? heading : null)
  }

  private readonly addOurs = (): void => {
    const { areas, houses, ground } = this
    addLayers(this.canvas, this.view, { areas, houses, ground })
    this.tuning.end(this.view)
  }

  // One is there now, or gone: what could not be drawn is asked for again, and somebody who waited is brought close.
  private readonly noteMaps = (): void => {
    this.houses.stock.askAgain()
    this.restyle()
    if (this.hand.now === 'off' && !this.view.isEdited)
      void this.canvas.once('style.load').then(() => this.comeBack('off'))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The place that was asked for, the dot while something goes on, or else the whole way. How a finger turned it stays.
  private place(ms: number, near?: number): void {
    const { bottom, right } = this.view.covered
    // the panel was not measured yet, and the map would slide as soon as it is
    if (!bottom && !right) return
    const duration = reducedMotion() || !this.isPlaced ? 0 : ms
    const padding: PaddingOptions = { ...this.view.covered, left: 0 }
    const isAsked = this.isComing || !this.isPlaced
    const area = shownArea.now()
    if (area && !this.isPlaced) this.hand.set('sent')
    if (area && this.hand.now === 'sent') {
      this.isPlaced = true
      showArea(this.canvas, area, padding, duration)
    } else if (this.view.isLive) this.placeHere(padding, duration, near)
    else if (this.hand.now === 'off' && showWay(this.canvas, this.view, { duration, isAsked })) this.isPlaced = true
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private placeHere(padding: PaddingOptions, duration: number, near?: number): void {
    const place = hereOn(this.view)
    if (!place || this.hand.now === 'away' || this.hand.isHeld) return
    const zoom = near ?? (this.isPlaced ? this.canvas.getZoom() : zoomAt(place))
    this.isPlaced = true
    const up = this.hand.now === 'ahead' ? phoneOn(this.view).heading : 0
    const turned = (this.hand.now === 'off' || this.hand.now === 'ahead') && {
      pitch: leanOf(this.view),
      bearing: up ?? this.canvas.getBearing(),
    }
    this.canvas.easeTo({ center: pointOf(place), zoom, padding, duration, ...turned })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Behind a picture of how it was.
  private restyle(): void {
    this.cover.hold(() => !!this.canvas.isStyleLoaded() && this.canvas.areTilesLoaded())
    this.tuning.begin(this.view)
    this.canvas.setStyle(mapStyle(this.view), { diff: false })
  }
}
