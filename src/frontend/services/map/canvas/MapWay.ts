import { Map as Canvas, setWorkerUrl } from 'maplibre-gl'
import { MAP_CAMERA } from '@/frontend/config/map/mapCamera'
import { MapAreas } from '@/frontend/services/map/areas/MapAreas'
import { setLens } from '@/frontend/services/map/camera/mapCamera'
import { MapCover } from '@/frontend/services/map/camera/MapCover'
import { isPointing } from '@/frontend/services/map/camera/mapHere'
import { MapPlacing } from '@/frontend/services/map/camera/MapPlacing'
import { MapCanvasRest } from '@/frontend/services/map/camera/MapCanvasRest'
import { MapGroundLayer } from '@/frontend/services/map/ground/MapGroundLayer'
import { MapHouseLayer } from '@/frontend/services/map/houses/MapHouseLayer'
import { addKeptTiles, noteError } from '@/frontend/services/map/canvas/mapKeptTiles'
import { mapStyle } from '@/frontend/services/map/style/mapStyle'
import { MapTuning } from '@/frontend/services/map/canvas/MapTuning'
import { MapWayDrawing } from '@/frontend/services/map/line/MapWayDrawing'
import { MapWayFinger } from '@/frontend/services/map/line/MapWayFinger'
import { mapOffline } from '@/frontend/services/map/offline/MapOffline'
import { mapPicked } from '@/frontend/services/map/offline/MapPicked'
import { recorderWhereabouts } from '@/frontend/services/recorder/RecorderWhereabouts'
import { addLayers, isRestyled } from './mapLayers'
import { mapFirstLook } from './mapFirstLook'
import type { MapNews, MapView } from '@/frontend/schemas/map/mapView'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapWay {
  private readonly canvas: Canvas
  private news: MapNews
  private view: MapView
  private readonly placing: MapPlacing
  private readonly page: MapCanvasRest
  private readonly tuning: MapTuning
  private readonly cover: MapCover
  private readonly drawing: MapWayDrawing
  private readonly houses: MapHouseLayer
  private readonly ground: MapGroundLayer
  private readonly areas: MapAreas
  private readonly finger: MapWayFinger
  private unfollow: (() => void) | null = null
  private readonly unlisten: () => void
  private whole: string
  private lostWith: MapView | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(container: HTMLElement, view: MapView, news: MapNews) {
    this.view = view
    this.news = news
    setWorkerUrl('/map/worker.mjs')
    addKeptTiles()
    this.canvas = new Canvas({ container, ...mapFirstLook(view) })
    setLens(this.canvas, view)
    this.placing = new MapPlacing(
      this.canvas,
      () => this.view,
      (hand) => this.news.moved(hand),
    )
    this.page = new MapCanvasRest(this.canvas)
    this.tuning = new MapTuning(this.canvas, view)
    this.cover = new MapCover(this.canvas)
    this.drawing = new MapWayDrawing(this.canvas, view, {
      goAlong: this.placing.goAlong,
      isClosed: () => this.page.isClosed,
    })
    this.houses = new MapHouseLayer(this.canvas)
    this.ground = new MapGroundLayer(this.canvas, this.drawing.way)
    this.houses.tune(view.fine)
    this.areas = new MapAreas(this.canvas, view, {
      pinned: (pins) => this.news.pinned(pins),
      left: () => this.placing.hand.set('away'),
    })
    this.canvas.on('style.load', this.addOurs)
    this.canvas.on('webglcontextlost', this.lose)
    this.canvas.on('webglcontextrestored', this.getBack)
    this.canvas.on('error', noteError)
    this.finger = new MapWayFinger(this.canvas, this.drawing, () => this.view.touch)
    this.whole = this.wholeMaps
    this.unlisten = mapOffline.subscribe(this.noteMaps)
    this.listen(view)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(view: MapView): void {
    const before = this.view
    this.view = view
    this.listen(view)
    if (this.lostWith) return
    if (view.fine !== before.fine) this.houses.tune(view.fine)
    if (isRestyled(before, view)) this.restyle()
    this.tuning.show(view)
    this.areas.show(view)
    this.drawing.show(view)
    this.placing.show(before, view)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  waitAhead(): void {
    this.listen(null)
    this.placing.place(0)
    this.page.closeOnceDrawn()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  goOn(view: MapView, news: MapNews): void {
    const wasSeen = this.page.open()
    this.placing.isPlaced &&= wasSeen && !mapPicked.shown.now()
    this.news = news
    news.moved(this.placing.hand.now)
    news.pinned(this.areas.pinned)
    this.show(view)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  rest(): void {
    if (mapPicked.shown.now()) mapPicked.shown.tell(null)
    this.listen(null)
    this.page.close()
  }

  readonly tap = (): void =>
    this.placing.comeBack(this.placing.hand.now === 'off' && isPointing(this.view) ? 'ahead' : 'off')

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
  private listen(view: MapView | null): void {
    const isLive = !!view?.isLive && !view.again
    if (isLive === !!this.unfollow) return
    this.unfollow?.()
    this.unfollow = isLive ? recorderWhereabouts.subscribe(this.follow) : null
  }

  private readonly follow = (): void => {
    this.drawing.notice()
    if (!this.placing.isPlaced) this.placing.place(MAP_CAMERA.moveMs)
  }

  private readonly addOurs = (): void => {
    const { areas, houses, ground } = this
    addLayers(this.canvas, this.view, { areas, houses, ground })
    this.tuning.end(this.view)
  }

  private readonly lose = (): void => {
    if (this.canvas.getTerrain()) this.canvas.terrain.tileManager.releaseAllRTT()
    this.lostWith ??= this.view
    this.tuning.begin(this.view)
  }

  private readonly getBack = (): void => {
    const now = this.view
    this.view = this.lostWith ?? now
    this.lostWith = null
    this.show(now)
    this.noteMaps()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private get wholeMaps(): string {
    const { maps } = mapOffline.now()
    return maps.flatMap(({ id, isWhole }) => (isWhole ? [id] : [])).join()
  }

  private readonly noteMaps = (): void => {
    const whole = this.wholeMaps
    if (whole === this.whole || this.lostWith) return
    this.whole = whole
    this.houses.stock.askAgain()
    this.restyle()
    if (this.placing.hand.now === 'off' && !this.view.isEdited)
      void this.canvas.once('style.load').then(() => this.placing.comeBack('off'))
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private restyle(): void {
    this.cover.hold(() => !!this.canvas.isStyleLoaded() && this.canvas.areTilesLoaded())
    this.tuning.begin(this.view)
    this.canvas.setStyle(mapStyle(this.view), { diff: false })
  }
}
