import type { Map as Canvas } from 'maplibre-gl'
import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { whereabouts } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'
import { beforeTheEye } from './beforeTheEye'
import { freshSheet } from './freshSheet'
import { DOT, drawDot } from './dot'
import { drawHere, drawLoose, type Unsure } from './drawHere'
import { Glide } from './Glide'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import type { Part } from '@/rules/activity/partsOf'
import { drawHaze } from './haze'
import { KeptFree } from './marks/KeptFree'
import type { Mark, MarkBox } from './marks/marks'
import { pick } from './points/pick'
import { type Bendable, Handles, type Shaped } from './points/Handles'
import { wayOf } from './lines/strokes'
import { tunedInk } from './ink/tunedInk'
import type { Stretch } from './lines/wayLines'
import { WayOnScreen } from './WayOnScreen'

export interface Drawn {
  theme: MapTheme
  /** hills and houses stand up, and the map leans */
  is3d: boolean
  fine: MapFine
  parts: Part[]
  marks: Mark[]
  /** how fast or how high each place is, from 0 to 1, by its number; null while the line only says where it goes */
  levels: ReadonlyMap<number, number> | null
  /** the part in full ink; the rest is quiet. Without one all of it is ink */
  marked: Stretch | null
  /** it is put right: seen from above, and nothing lies beside its place */
  isEdited: boolean
  /** the line whose dots can be pulled, while it is put right */
  bendable: Bendable | null
  /** the dot of a way that was gone; a live map has the one of the phone */
  at: Place | null
  unsure: Unsure | null
  isLive: boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way and the dot, on a sheet of their own over the map.
export class WayDrawing {
  readonly way: WayOnScreen
  private readonly free: KeptFree
  private readonly map: Canvas
  private readonly sheet: HTMLCanvasElement
  private drawn: Drawn
  private readonly glide = new Glide()
  private frame = 0
  // What a finger can mean, as it was drawn last.
  private boxes: MarkBox[] = []
  private readonly handles = new Handles()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawn: Drawn) {
    this.map = map
    this.drawn = drawn
    this.way = new WayOnScreen(map, drawn)
    this.free = new KeptFree(map)
    this.free.show(drawn.marks)
    this.sheet = document.createElement('canvas')
    this.sheet.className = 'act-way'
    this.sheet.setAttribute('aria-hidden', 'true')
    map.getCanvasContainer().append(this.sheet)
    map.on('render', this.redraw)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(drawn: Drawn): void {
    this.drawn = drawn
    this.handles.drop()
    this.way.bend(null)
    this.way.show(drawn)
    this.free.show(drawn.marks)
    this.notice()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The dot moved, or turned: only this sheet is drawn again, not the map under it.
  notice(): void {
    if (this.drawn.isLive) {
      this.glide.to(whereabouts.now())
      this.way.noteHere(whereabouts.now())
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
  // The number of the place of the way a finger means, as it was drawn last; null beside it.
  pick(at: { x: number; y: number }): number | null {
    return pick({ boxes: this.boxes, lines: this.way.onScreen }, at)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // True when a finger that begins here means one of the dots.
  take(at: { x: number; y: number }): boolean {
    const isTaken = !!this.drawn.bendable && this.handles.take(at)
    if (isTaken) this.next()
    return isTaken
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The line goes with the finger, before anything is saved.
  pull({ x, y }: { x: number; y: number }): void {
    const { off } = this.handles
    const { lat, lng } = this.map.unproject([x + off.x, y + off.y])
    this.handles.pull({ lat, lon: lng })
    this.way.bend(this.handles.bent)
    this.next()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What the finger did; null when the line stays as it was.
  letGo(): Shaped | null {
    const pulled = this.handles.letGo()
    this.way.bend(null)
    this.next()
    return pulled
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The finger meant the map after all.
  drop(): void {
    this.handles.drop()
    this.way.bend(null)
    this.next()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // A tap beside the dots.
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
    this.boxes = this.way.draw(pen)
    this.drawPoints(pen, ink)
    if (!isLive) return
    const isBefore = beforeTheEye(this.map)
    const here = { map: this.map, ink, fine, shown: this.glide.now(), now: whereabouts.now(), unsure, isBefore }
    drawLoose(pen, here)
    const isBlinking = drawHere(pen, here)
    if (here.shown.isGliding || (isBlinking && !reducedMotion())) this.next()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The dots that can be pulled, and the place that is read on a graph.
  private drawPoints(pen: CanvasRenderingContext2D, ink: MapInk): void {
    const { at, isLive, fine, bendable } = this.drawn
    const { projected: project } = this.way
    const { clientWidth, clientHeight } = this.map.getCanvas()
    const { top = 0, right = 0, bottom = 0 } = this.map.getPadding()
    const room = { top, right: clientWidth - right, bottom: clientHeight - bottom }
    this.handles.place(bendable, { project, room })
    this.handles.draw(pen, { ink, way: wayOf(fine) })
    const dot = at && !isLive && project(at)
    // as on the graph, and no colour of the way: that would be one more end of it
    if (dot) drawDot(pen, dot, ink.way, (DOT * fine.markerSize) / 100)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private next(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      this.draw()
    })
  }
}
