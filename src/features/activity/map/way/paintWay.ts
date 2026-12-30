import type { Map as Canvas } from 'maplibre-gl'
import type { Place } from '@/rules/activity/distance'
import { toTheRight } from './lines/bendsOf'
import { inksOf } from './ink/inksOf'
import { type Dot, type ScreenLine, screenLines } from './lines/screenLines'
import { type Stroke, wayOf } from './lines/strokes'
import { tunedInk } from './ink/tunedInk'
import type { Drawn } from './WayDrawing'
import type { WayLine } from './lines/wayLines'
import { colorIn, wayStrokes } from './lines/wayStrokes'

export interface Painted {
  /** in the order they are drawn */
  strokes: (Stroke & { path: Path2D })[]
  /** the places the phone was not sure of */
  scatters: { dots: Dot[]; color: string }[]
  /** where the way itself lies, for a finger */
  onScreen: ScreenLine[]
}

interface Way {
  lines: { quiet: WayLine[]; ink: WayLine[] }
  /** how far along each place is */
  along: ReadonlyMap<number, number>
  isBefore: (place: Place) => boolean
}

// px to the right; a dot that is pulled lies on its line.
export const asideOf = ({ isEdited, fine }: Pick<Drawn, 'isEdited' | 'fine'>): number =>
  isEdited ? 0 : (wayOf(fine).width + 1) / 2

// The way as it lies on the map now, the quiet part of it under the rest.
export function paintWay(map: Canvas, drawn: Drawn, { lines, along, isBefore }: Way): Painted {
  const ink = tunedInk(drawn.theme, drawn.fine)
  const way = wayOf(drawn.fine)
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
