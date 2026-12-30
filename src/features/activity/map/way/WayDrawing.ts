import type { Map as Canvas } from 'maplibre-gl'
import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import type { Xray } from '@/features/activity/map/xray/Xray'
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
import { pick, type Picked } from './points/pick'
import { drawTaken, type HandleDot, type Handles } from './points/pointHandles'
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
  /** while something is put right */
  handles: Handles | null
  /** the dot of a way that was gone; a live map has the one of the phone */
  at: Place | null
  unsure: Unsure | null
  isLive: boolean
}

// px from a point that is taken at which a finger means it
const GRAB = 30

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
  private points: HandleDot[] = []
  private taken: HandleDot | null = null
  // Where a finger holds the point that is taken.
  private held: Place | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, xray: Xray, drawn: Drawn) {
    this.map = map
    this.drawn = drawn
    this.way = new WayOnScreen(map, xray, drawn)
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
    this.held = null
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
  // What a finger means, as it was drawn last.
  pick(at: { x: number; y: number }): Picked {
    return pick({ points: this.drawn.handles ? this.points : [], boxes: this.boxes, lines: this.way.onScreen }, at)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  isOnTaken({ x, y }: { x: number; y: number }): boolean {
    return !!this.drawn.handles && !!this.taken && Math.hypot(this.taken.x - x, this.taken.y - y) <= GRAB
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The point follows the finger, before anything is saved.
  drag(place: Place): void {
    this.held = place
    this.next()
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
  // The points that can be taken, and the place that is read on a graph.
  private drawPoints(pen: CanvasRenderingContext2D, ink: MapInk): void {
    const { at, isLive, fine, handles } = this.drawn
    const { projected: project } = this.way
    const { points, taken } = handles
      ? drawTaken(pen, handles, { ink, held: this.held, way: wayOf(fine), project })
      : { points: [], taken: null }
    this.points = points
    this.taken = taken
    const dot = at && !isLive && project(at)
    if (dot) drawDot(pen, dot, ink.along[2], (DOT * fine.markerSize) / 100)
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
