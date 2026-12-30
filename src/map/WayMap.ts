import { Map as Canvas, type PaddingOptions, setWorkerUrl } from 'maplibre-gl'
import { AreasOnMap } from '@/map/areas/AreasOnMap'
import {
  isCovered,
  isElsewhere,
  leanOf,
  pointOf,
  setLens,
  showArea,
  showWay,
  zoomAt,
  zoomBack,
} from '@/map/camera/camera'
import { Cover } from '@/map/camera/Cover'
import { GoingAlong } from '@/map/camera/GoingAlong'
import { hereOn, isPointing, phoneOn } from '@/map/camera/here'
import { MapHand } from '@/map/camera/MapHand'
import { PageHold } from '@/map/camera/PageHold'
import { GroundLayer } from '@/map/ground/GroundLayer'
import { HouseLayer } from '@/map/houses/HouseLayer'
import { addKeptTiles, noteError } from '@/map/style/keptTiles'
import { mapStyle } from '@/map/style/mapStyle'
import { Tuning } from '@/map/style/Tuning'
import type { Shown } from '@/map/way/Glide'
import { WayDrawing } from '@/map/way/WayDrawing'
import { WayFinger } from '@/map/way/WayFinger'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import { offlineMaps } from '@/page/atlas/offline/OfflineMaps'
import { shownArea } from '@/page/atlas/offline/pickedAreas'
import { whereabouts } from '@/page/recording/Whereabouts'
import { addLayers, isRestyled } from './addLayers'
import { firstLook } from './firstLook'
import type { MapNews, MapView } from './mapView'

const MOVE_MS = 700

const PANEL_MS = 380

const wholeOnes = (): string =>
  offlineMaps
    .now()
    .maps.flatMap(({ id, isWhole }) => (isWhole ? [id] : []))
    .join()

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function onMapsChange(told: () => void): () => void {
  let before = wholeOnes()
  return offlineMaps.subscribe(() => {
    const now = wholeOnes()
    if (now === before) return
    before = now
    told()
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class WayMap {
  private readonly canvas: Canvas
  private news: MapNews
  private view: MapView
  private readonly hand: MapHand
  private readonly going: GoingAlong
  private isPlaced = false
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
    setWorkerUrl('/map/worker.mjs')
    addKeptTiles()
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
    const isOther = view.isLive !== before.isLive
    if (isGoing && (isOther || (view.at === before.at && this.hand.now !== 'ahead'))) this.hand.set('off')
    const isPanel = isCovered(before, view)
    if (view.again && !before.again) this.comeBack('off')
    else if (isPanel || !this.isPlaced || isGoing) this.place(isPanel ? PANEL_MS : MOVE_MS)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  waitAhead(): void {
    this.listen(null)
    this.place(0)
    this.page.closeOnceDrawn()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  goOn(view: MapView, news: MapNews): void {
    const wasSeen = this.page.open()
    this.isPlaced &&= wasSeen && !shownArea.now()
    this.news = news
    news.moved(this.hand.now)
    news.pinned(this.areas.pinned)
    this.show(view)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  rest(): void {
    if (shownArea.now()) shownArea.tell(null)
    this.listen(null)
    this.page.close()
  }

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
    if (shownArea.now()) shownArea.tell(null)
    this.hand.set(hand)
    this.place(MOVE_MS, zoom)
    this.isComing = false
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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

  private readonly noteMaps = (): void => {
    this.houses.stock.askAgain()
    this.restyle()
    if (this.hand.now === 'off' && !this.view.isEdited)
      void this.canvas.once('style.load').then(() => this.comeBack('off'))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private place(ms: number, near?: number): void {
    const { bottom, right } = this.view.covered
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
  private restyle(): void {
    this.cover.hold(() => !!this.canvas.isStyleLoaded() && this.canvas.areTilesLoaded())
    this.tuning.begin(this.view)
    this.canvas.setStyle(mapStyle(this.view), { diff: false })
  }
}
