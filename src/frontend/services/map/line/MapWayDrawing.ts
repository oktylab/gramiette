import type { UiPoint } from '@/frontend/schemas/uiShapes'
import type { Map as Canvas } from 'maplibre-gl'
import { MAP_DOT } from '@/frontend/config/map/mapMarks'
import type { MapInk } from '@/frontend/config/map/map'
import { beforeTheEye } from '@/frontend/services/map/camera/mapEye'
import { dotOn } from '@/frontend/services/map/camera/mapHere'
import type { MapDrawn, MapShaped } from '@/frontend/schemas/map/mapView'
import { drawDot, drawHaze, freshSheet, newSheet } from '@/frontend/services/map/line/mapPen'
import { wayLook } from '@/frontend/services/map/line/mapStrokes'
import { MapHandles } from '@/frontend/services/map/line/MapHandles'
import { mapPick } from '@/frontend/utils/map/mapPick'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { activityFreshPlaces } from '@/frontend/utils/activity/activityFreshPlaces'
import { tunedInk } from '@/frontend/utils/map/mapInk'
import { mapDrawHere } from './mapDrawHere'
import { mapDrawHeard } from './mapDrawHeard'
import type { MapMarkBox } from './mapDrawMarks'
import { MapGlide, type MapShownDot } from './MapGlide'
import { MapKeptFree } from './MapKeptFree'
import { MapWayOnScreen } from './MapWayOnScreen'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface MapDrawnOn {
  goAlong: (dot: MapShownDot) => boolean
  isClosed: () => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapWayDrawing {
  readonly way: MapWayOnScreen
  private readonly free: MapKeptFree
  private readonly map: Canvas
  private readonly sheet = newSheet()
  private drawn: MapDrawn
  private readonly page: MapDrawnOn
  private glide = new MapGlide()
  private frame = 0
  private quiet: ReturnType<typeof setTimeout> | undefined
  private boxes: MapMarkBox[] = []
  private readonly handles = new MapHandles()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawn: MapDrawn, page: MapDrawnOn) {
    this.map = map
    this.page = page
    this.drawn = drawn
    this.way = new MapWayOnScreen(map, drawn)
    this.free = new MapKeptFree(map)
    this.free.show(drawn.marks)
    map.getCanvasContainer().append(this.sheet)
    map.on('render', this.redraw)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(drawn: MapDrawn): void {
    if (drawn.again?.leaps !== this.drawn.again?.leaps) this.glide = new MapGlide()
    if (drawn.parts !== this.drawn.parts || !this.handles.isOn(drawn.bendable)) this.handles.drop()
    this.drawn = drawn
    this.way.bend(this.handles.bent)
    this.way.show(drawn)
    this.free.show(drawn.marks)
    this.notice()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  notice(): void {
    if (this.drawn.isLive) this.glide.to(dotOn(this.drawn), this.drawn.unsure?.tail ?? [])
    this.next()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    cancelAnimationFrame(this.frame)
    clearTimeout(this.quiet)
    this.frame = -1
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  pick(at: UiPoint): number | null {
    return mapPick({ boxes: this.boxes, lines: this.way.onScreen }, at)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  take(at: UiPoint): boolean {
    const isTaken = !!this.drawn.bendable && this.handles.take(at)
    if (isTaken) this.next()
    return isTaken
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  pull({ x, y }: UiPoint): void {
    const { off } = this.handles
    const { lat, lng } = this.map.unproject([x + off.x, y + off.y])
    this.handles.pull({ lat, lon: lng })
    this.way.bend(this.handles.bent)
    this.next()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  letGo(): MapShaped | null {
    const pulled = this.handles.letGo()
    this.way.bend(this.handles.bent)
    this.next()
    return pulled
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  drop(): void {
    this.handles.drop()
    this.way.bend(null)
    this.next()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  forget(): void {
    if (this.handles.forget()) this.next()
  }

  private readonly redraw = (): void => {
    this.way.move()
    this.draw()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private draw(): void {
    const pen = freshSheet(this.map, this.sheet)
    if (!pen) return
    const { theme, isLive, is3d, fine, unsure, again } = this.drawn
    const ink = tunedInk(theme, fine)
    if (is3d && fine.haze) drawHaze(pen, this.map, ink.ground, fine.haze / 100)
    pen.lineCap = 'round'
    pen.lineJoin = 'round'
    const shown = this.glide.now()
    this.boxes = this.way.draw(pen, { place: shown.place, end: isLive && unsure ? shown.end : [] })
    this.drawPoints(pen, ink)
    if (!isLive) return
    const here = {
      map: this.map,
      fine,
      shown,
      color: this.way.endInk(ink),
      now: dotOn(this.drawn),
      unsure,
      isBefore: beforeTheEye(this.map),
    }
    const heard = again ? here.now.heard : activityFreshPlaces(here.now.heard, Date.now() / 1000)
    if (shown.place) mapDrawHeard(pen, heard, { map: this.map, ink, from: shown.place })
    const isBlinking = mapDrawHere(pen, here)
    if (here.shown.isGliding || (isBlinking && !reducedMotion())) this.next()
    clearTimeout(this.quiet)
    if (heard.length && !again) this.quiet = setTimeout(() => this.next(), 1000)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drawPoints(pen: CanvasRenderingContext2D, ink: MapInk): void {
    const { at, isLive, fine, bendable } = this.drawn
    const { projected: project } = this.way
    const { clientWidth, clientHeight } = this.map.getCanvas()
    const { top = 0, right = 0, bottom = 0 } = this.map.getPadding()
    const room = { top, right: clientWidth - right, bottom: clientHeight - bottom }
    this.handles.place(bendable, { project, room })
    this.handles.draw(pen, { ink, way: wayLook(fine) })
    const dot = at && !isLive && project(at)
    if (dot) drawDot(pen, dot, ink.way, (MAP_DOT.radiusPx * fine.markerSize) / 100)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private next(): void {
    if (this.page.isClosed()) return
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      if (this.page.isClosed()) return
      if (this.page.goAlong(this.glide.now())) this.next()
      else this.draw()
    })
  }
}
