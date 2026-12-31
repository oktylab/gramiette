import type { UiPoint } from '@/frontend/schemas/uiShapes'
import type { Map as Canvas } from 'maplibre-gl'
import { MAP_DOT } from '@/frontend/config/map/mapMarks'
import type { MapInk } from '@/frontend/config/map/map'
import { beforeTheEye } from '@/frontend/services/map/camera/mapEye'
import { phoneOn } from '@/frontend/services/map/camera/mapHere'
import type { MapDrawn, MapShaped } from '@/frontend/schemas/map/mapView'
import { drawDot, drawHaze, freshSheet } from '@/frontend/services/map/line/mapPen'
import { wayLook } from '@/frontend/services/map/line/mapStrokes'
import { MapHandles } from '@/frontend/services/map/line/MapHandles'
import { mapPick } from '@/frontend/utils/map/mapPick'
import { reducedMotion } from '@/frontend/services/look/lookReducedMotion'
import { tunedInk } from '@/frontend/utils/map/mapInk'
import { drawHere, drawLoose } from './mapDrawHere'
import type { MapMarkBox } from './mapDrawMarks'
import { MapGlide, type MapShownDot } from './MapGlide'
import { MapKeptFree } from './MapKeptFree'
import { MapWayOnScreen } from './MapWayOnScreen'
import { uiLooks } from '@/frontend/utils/ui/uiLooks'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapWayDrawing {
  readonly way: MapWayOnScreen
  private readonly free: MapKeptFree
  private readonly map: Canvas
  private readonly sheet: HTMLCanvasElement
  private drawn: MapDrawn
  private readonly goAlong: (dot: MapShownDot) => boolean
  private glide = new MapGlide()
  private frame = 0
  private boxes: MapMarkBox[] = []
  private readonly handles = new MapHandles()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawn: MapDrawn, goAlong: (dot: MapShownDot) => boolean) {
    this.map = map
    this.goAlong = goAlong
    this.drawn = drawn
    this.way = new MapWayOnScreen(map, drawn)
    this.free = new MapKeptFree(map)
    this.free.show(drawn.marks)
    this.sheet = document.createElement('canvas')
    this.sheet.className = uiLooks('pointer-events-none absolute inset-0 size-full')
    this.sheet.setAttribute('aria-hidden', 'true')
    map.getCanvasContainer().append(this.sheet)
    map.on('render', this.redraw)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(drawn: MapDrawn): void {
    if (drawn.again?.leaps !== this.drawn.again?.leaps) this.glide = new MapGlide()
    this.drawn = drawn
    this.handles.drop()
    this.way.bend(null)
    this.way.show(drawn)
    this.free.show(drawn.marks)
    this.notice()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  notice(): void {
    if (this.drawn.isLive) {
      const now = phoneOn(this.drawn)
      this.glide.to(now, this.drawn.unsure?.tail ?? [])
      this.way.noteHere(now)
    }
    this.next()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  remove(): void {
    cancelAnimationFrame(this.frame)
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
    this.way.bend(null)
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
    const { theme, isLive, is3d, fine, unsure } = this.drawn
    const ink = tunedInk(theme, fine)
    if (is3d && fine.haze) drawHaze(pen, this.map, ink.ground, fine.haze / 100)
    pen.lineCap = 'round'
    pen.lineJoin = 'round'
    const shown = this.glide.now()
    this.boxes = this.way.draw(pen, isLive && unsure ? shown.end : [])
    this.drawPoints(pen, ink)
    if (!isLive) return
    const here = {
      map: this.map,
      fine,
      shown,
      color: this.way.endInk(ink),
      now: phoneOn(this.drawn),
      unsure,
      isBefore: beforeTheEye(this.map),
    }
    drawLoose(pen, here)
    const isBlinking = drawHere(pen, here)
    if (here.shown.isGliding || (isBlinking && !reducedMotion())) this.next()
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
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      if (this.goAlong(this.glide.now())) this.next()
      else this.draw()
    })
  }
}
