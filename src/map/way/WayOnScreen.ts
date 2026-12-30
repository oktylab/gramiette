import type { Map as Canvas } from 'maplibre-gl'
import type { MapInk } from '@/config/map'
import { beforeTheEye, flatOf } from '@/map/camera/eye'
import type { Drawn, Mark, Stretch, Unsure } from '@/map/mapView'
import {
  colorIn,
  type Dot,
  endOf,
  type Levels,
  type ScreenLine,
  screenLines,
  stroke,
  type Stroke,
  toTheRight,
  wayLook,
  wayStrokes,
} from '@/map/pen/strokes'
import type { Whereabout } from '@/page/recording/Whereabouts'
import { alongOf, type Place } from '@/rules/activity/line/line'
import { alongInks, inkAlong, levelInks, tunedInk } from '@/rules/map/ink'
import { drawGround, type Ground, groundOf } from './doubt'
import { groundHere, muchOf } from './drawHere'
import { drawMarks, type MarkBox } from './drawMarks'
import { drawScatter } from './drawScatter'
import { RawPoints } from './RawPoints'
import { type WayLine, wayLines } from './wayLines'

type Projected = (place: Place) => { x: number; y: number } | null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class WayOnScreen {
  isWrapped = false
  private readonly map: Canvas
  private drawn: Drawn
  private lines: { quiet: WayLine[]; ink: WayLine[] } = { quiet: [], ink: [] }
  private painted: Painted | null = null
  private readonly raw = new RawPoints()
  private known: Ground[] = []
  private live: { now: Whereabout; unsure: Unsure | null; grounds: Ground[] } | null = null
  private bent: Stretch | null = null
  private along: ReadonlyMap<number, number> = new Map()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawn: Drawn) {
    this.map = map
    this.drawn = drawn
    this.along = drawn.again?.along ?? alongOf(drawn.parts)
    this.raw.show(drawn.raw)
    this.sort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(drawn: Drawn): void {
    const { parts, marked, fine } = this.drawn
    const isOther = (['levels', 'theme', 'fine', 'isEdited'] as const).some((key) => drawn[key] !== this.drawn[key])
    this.drawn = drawn
    this.raw.show(drawn.raw)
    if (drawn.parts !== parts) this.along = drawn.again?.along ?? alongOf(drawn.parts)
    if (drawn.parts !== parts || drawn.marked !== marked || drawn.fine.areaMelt !== fine.areaMelt) this.sort()
    if (isOther) this.painted = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  noteHere(now: Whereabout): void {
    const { unsure, isLive } = this.drawn
    const { live } = this
    if (!isLive || (live?.now.place === now.place && live.now.isOff === now.isOff && live.unsure === unsure)) return
    this.live = { now, unsure, grounds: groundHere(now, unsure, this.drawn.fine) }
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  bend(bent: Stretch | null): void {
    if (bent?.from === this.bent?.from && bent?.to === this.bent?.to) return
    this.bent = bent
    this.sort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  move(): void {
    this.painted = null
    this.raw.move()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get grounds(): Ground[] {
    return this.drawn.isLive && this.live ? [...this.known, ...this.live.grounds] : this.known
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get look(): Pick<Drawn, 'theme' | 'fine'> {
    return this.drawn
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get onScreen(): Painted['onScreen'] {
    return this.painted?.onScreen ?? []
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(pen: CanvasRenderingContext2D, end: Place[]): MarkBox[] {
    const { theme, fine } = this.drawn
    const project = this.projected
    if (!this.isWrapped) drawGround(pen, this.grounds, { ink: tunedInk(theme, fine), much: muchOf(fine), project })
    const isBefore = beforeTheEye(this.map)
    const [ink, way] = [tunedInk(theme, fine), wayLook(fine)]
    this.raw.draw(pen, this.map, { color: ink.words, flat: flatOf(this.map.getPitch()), isBefore })
    const path = endOf(
      end.filter(isBefore).map(({ lat, lon }) => this.map.project([lon, lat])),
      asideOf(this.drawn),
    )
    stroke(pen, path, { color: ink.halo, width: way.halo, alpha: way.haloAlpha })
    this.drawLine(pen)
    stroke(pen, path, { color: this.endInk(ink), width: way.width })
    return this.drawMarks(pen, project)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  endInk(ink: MapInk): string {
    const { again, levels, parts } = this.drawn
    const last = parts.at(-1)?.ids.at(-1) ?? 0
    return again ? inkAlong(ink, levels?.get(last) ?? this.along.get(last) ?? 0) : ink.along[2]
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get projected(): Projected {
    const isBefore = beforeTheEye(this.map)
    return (place) => (isBefore(place) ? this.map.project([place.lon, place.lat]) : null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private sort(): void {
    this.painted = null
    const { parts, marked, fine } = this.drawn
    this.lines = wayLines(parts, marked, this.bent)
    this.known = groundOf(
      parts.filter(({ is, from, to }) => is === 'unsure' && isIn(marked, from, to)),
      fine,
    )
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drawLine(pen: CanvasRenderingContext2D): void {
    pen.lineCap = 'round'
    pen.lineJoin = 'round'
    const isBefore = beforeTheEye(this.map)
    this.painted ??= paintWay(this.map, this.drawn, { lines: this.lines, along: this.along, isBefore })
    const flat = flatOf(this.map.getPitch())
    for (const { dots, color } of this.painted.scatters) drawScatter(pen, dots, { color, flat, fine: this.drawn.fine })
    for (const one of this.painted.strokes) stroke(pen, one.path, one)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drawMarks(pen: CanvasRenderingContext2D, project: Projected): MarkBox[] {
    const { fine, marked, marks, levels, theme } = this.drawn
    const isLoud = ({ id }: Mark): boolean => !marked || (id >= marked.from && id <= marked.to)
    return drawMarks(pen, marks, {
      ink: tunedInk(theme, fine),
      fine,
      width: wayLook(fine).width,
      hasWords: !levels && !marked,
      isLoud,
      at: project,
      line: this.onScreen.flatMap(({ pieces }) => pieces.flat()),
    })
  }
}

interface Painted {
  strokes: (Stroke & { path: Path2D })[]
  scatters: { dots: Dot[]; color: string }[]
  onScreen: ScreenLine[]
}

interface Way {
  lines: { quiet: WayLine[]; ink: WayLine[] }
  along: ReadonlyMap<number, number>
  isBefore: (place: Place) => boolean
}

const isIn = (marked: Stretch | null, from: number, to: number): boolean =>
  !marked || (from < marked.to && to > marked.from)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inksOf({ theme, fine, levels }: Drawn, along: ReadonlyMap<number, number>): Levels {
  const ink = tunedInk(theme, fine)
  return levels ? { of: levels, inks: levelInks(ink) } : { of: along, inks: alongInks(ink) }
}

const asideOf = ({ isEdited, fine }: Pick<Drawn, 'isEdited' | 'fine'>): number =>
  isEdited ? 0 : (wayLook(fine).width + 1) / 2

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function paintWay(map: Canvas, drawn: Drawn, { lines, along, isBefore }: Way): Painted {
  const ink = tunedInk(drawn.theme, drawn.fine)
  const way = wayLook(drawn.fine)
  const levels = inksOf(drawn, along)
  const project = ({ lat, lon }: Place): { x: number; y: number } => map.project([lon, lat])
  const [quiet, loud] = [screenLines(lines.quiet, project, isBefore), screenLines(lines.ink, project, isBefore)]
  const scattersOf = (all: ScreenLine[], isQuiet: boolean): Painted['scatters'] =>
    all
      .filter(({ is }) => is === 'unsure')
      .flatMap((line) => line.pieces.map((dots) => ({ dots, color: isQuiet ? ink.wayQuiet : colorIn(line, levels) })))
  const aside = asideOf(drawn)
  const beside = (all: ScreenLine[]): ScreenLine[] =>
    all.map(({ is, pieces }) => ({ is, pieces: pieces.map((piece) => toTheRight(piece, aside)) }))
  return {
    onScreen: [...quiet, ...loud],
    scatters: [...scattersOf(quiet, true), ...scattersOf(loud, false)],
    strokes: [
      ...wayStrokes(beside(quiet), { ink, way, levels: null }),
      ...wayStrokes(beside(loud), { ink, way, levels }),
    ],
  }
}
