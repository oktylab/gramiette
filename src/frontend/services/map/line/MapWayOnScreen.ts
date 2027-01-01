import type { UiPoint, UiSpan } from '@/frontend/schemas/uiShapes'
import type { Map as Canvas } from 'maplibre-gl'
import type { MapInk } from '@/frontend/config/map/map'
import { MAP_STYLE } from '@/frontend/config/map/mapLook'
import { beforeTheEye, flatOf, screenOf } from '@/frontend/services/map/camera/mapEye'
import type { MapDrawn, MapMark } from '@/frontend/schemas/map/mapView'
import { slantOf, stroke, wayLook } from '@/frontend/services/map/line/mapStrokes'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { activityAlong } from '@/frontend/utils/activity/activityAlong'
import { inkAlong, tunedInk } from '@/frontend/utils/map/mapInk'
import type { MapPassed } from '@/frontend/utils/map/mapPassed'
import { type MapGround, mapGround } from '@/frontend/utils/map/mapGround'
import { mapDrawGround } from './mapDrawGround'
import { mapDrawMarks, type MapMarkBox } from './mapDrawMarks'
import { mapDrawScatter } from './mapDrawScatter'
import type { MapShownDot } from './MapGlide'
import { MapRawPoints } from './MapRawPoints'
import { asideOf, type MapPainted, paintWay } from './mapWayPaint'
import { mapJoined, mapOnward, type MapOnward } from '@/frontend/utils/map/mapOnward'
import { type MapWayLine, mapWayAhead, mapWayLines } from '@/frontend/utils/map/mapWayLines'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Projected = (place: LinePlace) => UiPoint | null

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class MapWayOnScreen {
  isWrapped = false
  grounds: MapGround[] = []
  private readonly map: Canvas
  private drawn: MapDrawn
  private lines: { quiet: MapWayLine[]; ink: MapWayLine[] } = { quiet: [], ink: [] }
  private painted: MapPainted | null = null
  private readonly raw = new MapRawPoints()
  private bent: UiSpan | null = null
  private onward: MapOnward = { path: [], until: 0 }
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
    const { parts, marked, fine, again } = this.drawn
    const isOther = (['levels', 'theme', 'fine', 'isEdited'] as const).some((key) => drawn[key] !== this.drawn[key])
    this.drawn = drawn
    this.raw.show(drawn.raw)
    if (drawn.parts !== parts) this.along = drawn.again?.along ?? activityAlong(drawn.parts)
    const isLater = drawn.again?.second !== again?.second
    if (isLater || drawn.parts !== parts || drawn.marked !== marked || drawn.fine.areaMelt !== fine.areaMelt)
      this.sort()
    if (isOther) this.painted = null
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
  draw(pen: CanvasRenderingContext2D, { place, end }: Pick<MapShownDot, 'place' | 'end'>): MapMarkBox[] {
    const { theme, fine } = this.drawn
    const project = this.projected
    if (!this.isWrapped || !this.map.getLayer(MAP_STYLE.unsure))
      mapDrawGround(pen, this.grounds, { ink: tunedInk(theme, fine), much: fine.areaColour / 100, project })
    const isBefore = beforeTheEye(this.map)
    const [ink, way] = [tunedInk(theme, fine), wayLook(fine)]
    this.raw.draw(pen, this.map, { ink, flat: flatOf(this.map.getPitch()), isBefore })
    const slant = (places: LinePlace[], aside: [number, number]): Path2D =>
      slantOf(places.filter(isBefore).map(screenOf(this.map)), asideOf(this.drawn), aside)
    const [path, ahead] = [slant(end, [1, 0]), slant(this.aheadOf(place), [0, 1])]
    for (const one of [path, ahead]) stroke(pen, one, { color: ink.halo, width: way.halo, alpha: way.haloAlpha })
    this.drawLine(pen)
    stroke(pen, ahead, { color: ink.wayQuiet, width: way.width })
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
  private aheadOf(dot: MapPassed | null): LinePlace[] {
    const { again, unsure } = this.drawn
    return again && dot ? mapJoined(this.onward.path, dot, unsure?.tail.length ? dot.t : again.second) : []
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private sort(): void {
    this.painted = null
    const { parts, marked, fine, again } = this.drawn
    this.lines = mapWayLines(parts, marked, this.bent)
    if (again) {
      this.onward = mapOnward(again.whole, this.drawn.unsure?.tail.at(-1)?.t ?? again.second)
      this.lines.quiet = mapWayAhead(again.whole.parts, this.onward.until)
    }
    this.grounds = mapGround(
      parts.filter(({ is, from, to }) => is === 'unsure' && (!marked || (from < marked.to && to > marked.from))),
      fine,
      this.grounds,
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
