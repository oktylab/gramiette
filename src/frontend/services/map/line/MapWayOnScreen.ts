import type { UiPoint, UiSpan } from '@/frontend/schemas/uiShapes'
import type { Map as Canvas } from 'maplibre-gl'
import type { MapInk } from '@/frontend/config/map/map'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'
import { beforeTheEye, flatOf, screenOf } from '@/frontend/services/map/camera/mapEye'
import type { MapDrawn, MapMark, MapUnsure } from '@/frontend/schemas/map/mapView'
import { endOf, stroke, wayLook } from '@/frontend/services/map/line/mapStrokes'
import type { RecorderWhereabout } from '@/frontend/services/recorder/RecorderWhereabouts'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { activityAlong } from '@/frontend/utils/activity/activityAlong'
import { inkAlong, tunedInk } from '@/frontend/utils/map/mapInk'
import { type MapGround, mapGround } from '@/frontend/utils/map/mapGround'
import { mapDrawGround } from './mapDrawGround'
import { groundHere } from './mapDrawHere'
import { mapDrawMarks, type MapMarkBox } from './mapDrawMarks'
import { mapDrawScatter } from './mapDrawScatter'
import { MapRawPoints } from './MapRawPoints'
import { asideOf, type MapPainted, paintWay } from './mapWayPaint'
import { type MapWayLine, mapWayAhead, mapWayLines } from '@/frontend/utils/map/mapWayLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Projected = (place: LinePlace) => UiPoint | null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapWayOnScreen {
  isWrapped = false
  private readonly map: Canvas
  private drawn: MapDrawn
  private lines: { quiet: MapWayLine[]; ink: MapWayLine[] } = { quiet: [], ink: [] }
  private painted: MapPainted | null = null
  private readonly raw = new MapRawPoints()
  private known: MapGround[] = []
  private live: { now: RecorderWhereabout; unsure: MapUnsure | null; grounds: MapGround[] } | null = null
  private bent: UiSpan | null = null
  private along: ReadonlyMap<number, number> = new Map()

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(map: Canvas, drawn: MapDrawn) {
    this.map = map
    this.drawn = drawn
    this.along = drawn.again?.along ?? activityAlong(drawn.parts)
    this.raw.show(drawn.raw)
    this.sort()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  show(drawn: MapDrawn): void {
    const { parts, marked, fine } = this.drawn
    const isOther = (['levels', 'theme', 'fine', 'isEdited'] as const).some((key) => drawn[key] !== this.drawn[key])
    this.drawn = drawn
    this.raw.show(drawn.raw)
    if (drawn.parts !== parts) this.along = drawn.again?.along ?? activityAlong(drawn.parts)
    if (drawn.parts !== parts || drawn.marked !== marked || drawn.fine.areaMelt !== fine.areaMelt) this.sort()
    if (isOther) this.painted = null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  noteHere(now: RecorderWhereabout): void {
    const { unsure, isLive } = this.drawn
    const { live } = this
    const isSame = (['place', 'acc', 'isOff'] as const).every((key) => live?.now[key] === now[key])
    if (!isLive || (live && isSame && live.unsure === unsure)) return
    this.live = { now, unsure, grounds: groundHere(now, unsure, this.drawn.fine) }
    this.map.triggerRepaint()
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  bend(bent: UiSpan | null): void {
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
  get grounds(): MapGround[] {
    return this.drawn.isLive && this.live ? [...this.known, ...this.live.grounds] : this.known
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get look(): Pick<MapDrawn, 'theme' | 'fine'> {
    return this.drawn
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get onScreen(): MapPainted['onScreen'] {
    return this.painted?.onScreen ?? []
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  draw(pen: CanvasRenderingContext2D, end: LinePlace[]): MapMarkBox[] {
    const { theme, fine } = this.drawn
    const project = this.projected
    if (!this.isWrapped || !this.map.getLayer(MAP_STYLE.unsure))
      mapDrawGround(pen, this.grounds, { ink: tunedInk(theme, fine), much: fine.areaColour / 100, project })
    const isBefore = beforeTheEye(this.map)
    const [ink, way] = [tunedInk(theme, fine), wayLook(fine)]
    const colors = { satellites: ink.words, networks: ink.networks }
    this.raw.draw(pen, this.map, { colors, flat: flatOf(this.map.getPitch()), isBefore })
    const path = endOf(end.filter(isBefore).map(screenOf(this.map)), asideOf(this.drawn))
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
    const onScreen = screenOf(this.map)
    return (place) => (isBefore(place) ? onScreen(place) : null)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private sort(): void {
    this.painted = null
    const { parts, marked, fine, again } = this.drawn
    this.lines = mapWayLines(parts, marked, this.bent)
    if (again) this.lines.quiet = mapWayAhead(again.whole.parts, parts.at(-1)?.to ?? 0)
    this.known = mapGround(
      parts.filter(({ is, from, to }) => is === 'unsure' && (!marked || (from < marked.to && to > marked.from))),
      fine,
      this.known,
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
    for (const { dots, color } of this.painted.scatters)
      mapDrawScatter(pen, dots, { color, flat, fine: this.drawn.fine })
    for (const one of this.painted.strokes) stroke(pen, one.path, one)
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private drawMarks(pen: CanvasRenderingContext2D, project: Projected): MapMarkBox[] {
    const { fine, marked, marks, levels, theme } = this.drawn
    const isLoud = ({ id }: MapMark): boolean => !marked || (id >= marked.from && id <= marked.to)
    return mapDrawMarks(pen, marks, {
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
