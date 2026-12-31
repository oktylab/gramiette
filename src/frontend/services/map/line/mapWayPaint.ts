import type { UiPoint } from '@/frontend/schemas/uiShapes'
import type { Map as Canvas } from 'maplibre-gl'
import type { MapDrawn } from '@/frontend/schemas/map/mapView'
import { alongInks, levelInks, tunedInk } from '@/frontend/utils/map/mapInk'
import { type MapDot, type MapScreenLine, screenLines, toTheRight } from '@/frontend/utils/map/mapScreenLine'
import type { MapWayLine } from '@/frontend/utils/map/mapWayLines'
import type { LinePlace } from '@/shared/calculations/activity/line/line'
import { colorIn, type MapLevels, type MapStroke, wayLook, wayStrokes } from './mapStrokes'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface MapPainted {
  strokes: (MapStroke & { path: Path2D })[]
  scatters: { dots: MapDot[]; color: string }[]
  onScreen: MapScreenLine[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Way {
  lines: { quiet: MapWayLine[]; ink: MapWayLine[] }
  along: ReadonlyMap<number, number>
  isBefore: (place: LinePlace) => boolean
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function inksOf({ theme, fine, levels }: MapDrawn, along: ReadonlyMap<number, number>): MapLevels {
  const ink = tunedInk(theme, fine)
  return levels ? { of: levels, inks: levelInks(ink) } : { of: along, inks: alongInks(ink) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const asideOf = ({ isEdited, fine }: Pick<MapDrawn, 'isEdited' | 'fine'>): number =>
  isEdited ? 0 : (wayLook(fine).width + 1) / 2

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function paintWay(map: Canvas, drawn: MapDrawn, { lines, along, isBefore }: Way): MapPainted {
  const ink = tunedInk(drawn.theme, drawn.fine)
  const way = wayLook(drawn.fine)
  const levels = inksOf(drawn, along)
  const project = ({ lat, lon }: LinePlace): UiPoint => map.project([lon, lat])
  const [quiet, loud] = [screenLines(lines.quiet, project, isBefore), screenLines(lines.ink, project, isBefore)]
  const scattersOf = (all: MapScreenLine[], isQuiet: boolean): MapPainted['scatters'] =>
    all
      .filter(({ is }) => is === 'unsure')
      .flatMap((line) => line.pieces.map((dots) => ({ dots, color: isQuiet ? ink.wayQuiet : colorIn(line, levels) })))
  const aside = asideOf(drawn)
  const beside = (all: MapScreenLine[]): MapScreenLine[] =>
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
