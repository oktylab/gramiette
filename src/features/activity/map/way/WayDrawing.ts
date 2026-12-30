import { type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import { MAP_INK, SURE_M } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import type { Track } from '@/domain/activity'
import { reducedMotion } from '@/page/app/look/LessMotion'
import { whereabouts } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'
import { drawArrow, drawDot, drawDoubt } from './dot'
import { Glide } from './Glide'
import type { MapTheme } from '@/features/activity/map/style/mapStyle'
import { drawHaze } from './haze'
import { blink, drawEnd, stroke, wayOf } from './strokes'
import { type Stretch, thinned, type WayLine, wayLines } from './wayLines'

// What is recorded and may still be wrong, because the phone is only just finding out where it is.
export interface Unsure {
  places: Place[]
  /** the newest place is not sure yet */
  isSettling: boolean
}

export interface Drawn {
  theme: MapTheme
  /** hills and houses stand up, and the map leans */
  is3d: boolean
  fine: MapFine
  track: Pick<Track, 'lat' | 'lon' | 'after'> | null
  /** the part in full ink; the rest is quiet. Without one all of it is ink */
  marked: Stretch | null
  /** the dot of a way that was gone; a live map has the one of the phone */
  at: Place | null
  unsure: Unsure | null
  isLive: boolean
}

// px of the whole world at zoom 0
const WORLD = 512
const AROUND_M = 40_075_016
const DEGREE = Math.PI / 180
// Nearer to the eye than this share of the way to the middle, a place is beside the camera or behind it.
const NEAREST = 0.1

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way and the dot, on a sheet of their own over the map. A line that belongs to the map is cut by every house that
// stands before it.
export class WayDrawing {
  private readonly map: Canvas
  private readonly sheet: HTMLCanvasElement
  private drawn: Drawn
  private quiet: WayLine[] = []
  private ink: WayLine[] = []
  private readonly glide = new Glide()
  private frame = 0
  // The way on the screen, the quiet part first. It stays while only the dot moves.
  private paths: { gaps: Path2D; whole: Path2D }[] | null = null

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawn: Drawn) {
    this.map = map
    this.drawn = drawn
    this.sheet = document.createElement('canvas')
    this.sheet.className = 'act-way'
    this.sheet.setAttribute('aria-hidden', 'true')
    map.getCanvasContainer().append(this.sheet)
    this.sort()
    map.on('render', this.redraw)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(drawn: Drawn): void {
    const { track, marked } = this.drawn
    this.drawn = drawn
    if (drawn.track !== track || drawn.marked !== marked) this.sort()
    this.notice()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The dot moved, or turned: only this sheet is drawn again, not the map under it.
  notice(): void {
    if (this.drawn.isLive) this.glide.to(whereabouts.now())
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
  private sort(): void {
    this.paths = null
    const { track, marked } = this.drawn
    const last = (track?.lat.length ?? 0) - 1
    const lines = (stretch: Stretch | null): WayLine[] =>
      track && last > 0 && stretch ? thinned(wayLines(track, stretch)) : []
    const all = { from: 0, to: last }
    this.quiet = lines(marked && all)
    this.ink = lines(marked ?? all)
  }

  // The map moved under the way.
  private readonly redraw = (): void => {
    this.paths = null
    this.draw()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private draw(): void {
    const pen = this.freshSheet()
    if (!pen) return
    const { theme, at, isLive, is3d, fine } = this.drawn
    const ink = MAP_INK[theme]
    const way = wayOf(fine)
    if (is3d && fine.haze) drawHaze(pen, this.map, ink.ground, fine.haze / 100)
    pen.lineCap = 'round'
    pen.lineJoin = 'round'
    const isBefore = this.beforeTheEye()
    this.paths ??= [this.quiet, this.ink].map((lines) => ({
      gaps: this.pathOf(lines, true, isBefore),
      whole: this.pathOf(lines, false, isBefore),
    }))
    for (const [i, { gaps, whole }] of this.paths.entries()) {
      const color = i ? ink.way : ink.wayQuiet
      stroke(pen, whole, { color: ink.halo, width: way.halo, alpha: way.haloAlpha })
      stroke(pen, whole, { color, width: way.width })
      stroke(pen, gaps, { color, width: way.gap, dash: way.dash })
    }
    if (at && !isLive && isBefore(at))
      drawDot(pen, this.map.project([at.lon, at.lat]), ink, { strength: 1, size: fine.markerSize / 100 })
    if (isLive) this.drawHere(pen, isBefore)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Where the phone is and which way it points. While it is not sure, it and the way to it blink softly inside the
  // circle it may be in.
  private drawHere(pen: CanvasRenderingContext2D, isBefore: (place: Place) => boolean): void {
    const { theme, unsure, fine } = this.drawn
    const size = fine.markerSize / 100
    const { place, heading, isGliding } = this.glide.now()
    const { acc, isOff } = whereabouts.now()
    // the place from before says nothing about now
    if (!place || isOff || !isBefore(place)) return
    const ink = MAP_INK[theme]
    const at = this.map.project([place.lon, place.lat])
    const isSure = isSureOf(acc, unsure)
    const strength = isSure ? 1 : blink()
    if (!isSure && acc !== null)
      drawDoubt(pen, at, ink, { radius: acc / this.metresPerPx(place), alpha: fine.doubt / 100 })
    if (unsure) {
      const end = this.pathOf([{ isGap: false, places: [...unsure.places, place] }], false, isBefore)
      drawEnd(pen, end, { ink, way: wayOf(fine), strength: unsure.isSettling ? strength * 0.7 : 1 })
    }
    if (heading === null) drawDot(pen, at, ink, { strength, size })
    else {
      const turned = { turn: heading - this.map.getBearing(), lean: this.map.getPitch() }
      drawArrow(pen, at, ink, { ...turned, strength, size })
    }
    if (isGliding || (!isSure && !reducedMotion())) this.next()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private next(): void {
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      this.draw()
    })
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private metresPerPx({ lat }: Place): number {
    return (AROUND_M * Math.cos(lat * DEGREE)) / (WORLD * 2 ** this.map.getZoom())
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // As large as the map, and empty.
  private freshSheet(): CanvasRenderingContext2D | null {
    const { width, height, clientWidth } = this.map.getCanvas()
    if (this.sheet.width !== width) this.sheet.width = width
    if (this.sheet.height !== height) this.sheet.height = height
    const pen = this.sheet.getContext('2d')
    const ratio = clientWidth ? width / clientWidth : 1
    pen?.setTransform(ratio, 0, 0, ratio, 0, 0)
    pen?.clearRect(0, 0, width, height)
    return pen
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private pathOf(lines: WayLine[], isGap: boolean, isBefore: (place: Place) => boolean): Path2D {
    const path = new Path2D()
    for (const { places } of lines.filter((line) => line.isGap === isGap)) {
      let isDown = false
      for (const place of places) {
        if (!isBefore(place)) {
          isDown = false
          continue
        }
        const { x, y } = this.map.project([place.lon, place.lat])
        if (isDown) path.lineTo(x, y)
        else path.moveTo(x, y)
        isDown = true
      }
    }
    return path
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // What lies behind the camera of a leaning map would be drawn upside down.
  private beforeTheEye(): (place: Place) => boolean {
    const { map } = this
    const pitch = map.getPitch() * DEGREE
    if (!pitch) return () => true
    const far = map.getCanvas().clientHeight / 2 / Math.tan((map.getVerticalFieldOfView() * DEGREE) / 2)
    const bearing = map.getBearing() * DEGREE
    const middle = MercatorCoordinate.fromLngLat(map.getCenter())
    const world = WORLD * 2 ** map.getZoom()
    return ({ lat, lon }) => {
      const { x, y } = MercatorCoordinate.fromLngLat([lon, lat])
      const ahead = ((x - middle.x) * Math.sin(bearing) - (y - middle.y) * Math.cos(bearing)) * world
      return far + ahead * Math.sin(pitch) > far * NEAREST
    }
  }
}

const isSureOf = (acc: number | null, unsure: Unsure | null): boolean =>
  acc !== null && acc <= SURE_M && !unsure?.isSettling
