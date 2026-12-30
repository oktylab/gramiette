import type { Map as Canvas } from 'maplibre-gl'
import type { Whereabout } from '@/page/recording/Whereabouts'
import type { Place } from '@/rules/activity/distance'
import { alongOf } from './lines/alongOf'
import { beforeTheEye } from './beforeTheEye'
import { flatOf } from './dot'
import { drawGround } from './ground/drawGround'
import { groundHere, muchOf, type Unsure } from './drawHere'
import { type Ground, groundOf } from './ground/groundOf'
import { drawMarks, type Mark, type MarkBox } from './marks/marks'
import { type Painted, paintWay } from './paintWay'
import { drawScatter } from './ground/scatter'
import { stroke, wayOf } from './lines/strokes'
import type { Drawn } from './WayDrawing'
import { tunedInk } from './ink/tunedInk'
import { type Stretch, type WayLine, wayLines } from './lines/wayLines'

type Projected = (place: Place) => { x: number; y: number } | null

const isIn = (marked: Stretch | null, from: number, to: number): boolean =>
  !marked || (from < marked.to && to > marked.from)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The way as it lies on the screen: its lines, its dots, and the ground where the phone was not sure. It follows the hills,
// and nothing that stands on them hides it.
export class WayOnScreen {
  // The map wraps the grounds over its hills and houses.
  isWrapped = false
  private readonly map: Canvas
  private drawn: Drawn
  private lines: { quiet: WayLine[]; ink: WayLine[] } = { quiet: [], ink: [] }
  // The way on the screen, the quiet part first. It stays while only the dot moves.
  private painted: Painted | null = null
  private known: Ground[] = []
  private live: { now: Whereabout; unsure: Unsure | null; grounds: Ground[] } | null = null
  // What a finger just puts somewhere else.
  private bent: Stretch | null = null
  // How far along each place is, for the ink of the line.
  private along: ReadonlyMap<number, number> = new Map()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawn: Drawn) {
    this.map = map
    this.drawn = drawn
    this.along = alongOf(drawn.parts)
    this.sort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(drawn: Drawn): void {
    const { parts, marked, fine } = this.drawn
    const isOther = (['levels', 'theme', 'fine', 'isEdited'] as const).some((key) => drawn[key] !== this.drawn[key])
    this.drawn = drawn
    if (drawn.parts !== parts) this.along = alongOf(drawn.parts)
    if (drawn.parts !== parts || drawn.marked !== marked || drawn.fine.areaMelt !== fine.areaMelt) this.sort()
    if (isOther) this.painted = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The phone said where it is. The compass speaks far more often, and changes no ground.
  noteHere(now: Whereabout): void {
    const { unsure, isLive } = this.drawn
    const { live } = this
    if (!isLive || (live?.now.place === now.place && live.now.isOff === now.isOff && live.unsure === unsure)) return
    this.live = { now, unsure, grounds: groundHere(now, unsure, this.drawn.fine) }
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Where it went until now stays there, but quiet.
  bend(bent: Stretch | null): void {
    if (bent?.from === this.bent?.from && bent?.to === this.bent?.to) return
    this.bent = bent
    this.sort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // The map moved under the way.
  move(): void {
    this.painted = null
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
  // Where the way itself lies, for a finger and for words that keep off it.
  get onScreen(): Painted['onScreen'] {
    return this.painted?.onScreen ?? []
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  // Over the map and all that stands on it. Answers where the marks lie.
  draw(pen: CanvasRenderingContext2D): MarkBox[] {
    const { theme, fine } = this.drawn
    const project = this.projected
    if (!this.isWrapped) drawGround(pen, this.grounds, { ink: tunedInk(theme, fine), much: muchOf(fine), project })
    this.drawLine(pen)
    return this.drawMarks(pen, project)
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
      width: wayOf(fine).width,
      // one thing at a time: no words while the line tells something else, or a part of it is looked at
      hasWords: !levels && !marked,
      isLoud,
      at: project,
      line: this.onScreen.flatMap(({ pieces }) => pieces.flat()),
    })
  }
}
