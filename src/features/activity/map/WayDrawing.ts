import { type Map as Canvas, MercatorCoordinate } from 'maplibre-gl'
import { MAP_INK } from '@/config/map'
import type { Track } from '@/domain/activity'
import type { Place } from '@/rules/activity/distance'
import type { MapTheme } from './mapStyle'
import { type Stretch, thinned, type WayLine, wayLines } from './wayLines'

export interface Drawn {
  theme: MapTheme
  track: Pick<Track, 'lat' | 'lon' | 'after'> | null
  /** the part in full ink; the rest is quiet. Without one all of it is ink */
  marked: Stretch | null
  /** the dot */
  at: Place | null
}

const WAY = { width: 5, halo: 9, gap: 3, dash: [3, 7] }
const DOT = { radius: 9, halo: 13 }
// px of the whole world at zoom 0
const WORLD = 512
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
    map.on('render', this.draw)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(drawn: Drawn): void {
    const { track, marked } = this.drawn
    this.drawn = drawn
    if (drawn.track !== track || drawn.marked !== marked) this.sort()
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private sort(): void {
    const { track, marked } = this.drawn
    const last = (track?.lat.length ?? 0) - 1
    const lines = (stretch: Stretch | null): WayLine[] =>
      track && last > 0 && stretch ? thinned(wayLines(track, stretch)) : []
    const all = { from: 0, to: last }
    this.quiet = lines(marked && all)
    this.ink = lines(marked ?? all)
  }

  private readonly draw = (): void => {
    const pen = this.freshSheet()
    if (!pen) return
    const { theme, at } = this.drawn
    const ink = MAP_INK[theme]
    pen.lineCap = 'round'
    pen.lineJoin = 'round'
    const isBefore = this.beforeTheEye()
    for (const [lines, color] of [
      [this.quiet, ink.wayQuiet],
      [this.ink, ink.way],
    ] as const) {
      const [gaps, whole] = [true, false].map((isGap) => this.pathOf(lines, isGap, isBefore))
      if (whole) stroke(pen, whole, { color: ink.halo, width: WAY.halo })
      if (whole) stroke(pen, whole, { color, width: WAY.width })
      if (gaps) stroke(pen, gaps, { color, width: WAY.gap, dash: WAY.dash })
    }
    if (!at || !isBefore(at)) return
    const middle = this.map.project([at.lon, at.lat])
    disc(pen, middle, { color: ink.halo, radius: DOT.halo })
    disc(pen, middle, { color: ink.way, radius: DOT.radius })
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

interface Stroke {
  color: string
  width: number
  dash?: number[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function stroke(pen: CanvasRenderingContext2D, path: Path2D, { color, width, dash = [] }: Stroke): void {
  pen.strokeStyle = color
  pen.lineWidth = width
  pen.setLineDash(dash)
  pen.stroke(path)
}

interface Disc {
  color: string
  radius: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function disc(pen: CanvasRenderingContext2D, { x, y }: { x: number; y: number }, { color, radius }: Disc): void {
  pen.fillStyle = color
  pen.beginPath()
  pen.arc(x, y, radius, 0, 2 * Math.PI)
  pen.fill()
}
