import type { MapInk } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import type { WayLine } from '@/map/way/wayLines'
import { reducedMotion } from '@/page/app/look/reducedMotion'
import type { Place } from '@/rules/activity/line/line'
import type { LevelInk } from '@/rules/map/ink'

const APART = 3.5

const AROUND = 9

const EDGE = 3

const [DASH, GAP] = [0.5, 1.9]

const BREAK = { width: 0.45, dash: [0.01, 2.2] }

const BLINK = { ms: 1700, faint: 0.25, full: 0.75 }

interface Bend {
  from: { x: number; y: number }
  over: Dot
  to: { x: number; y: number }
}

export interface Dot {
  x: number
  y: number
  id: number
}

export interface ScreenLine {
  is: WayLine['is']
  pieces: Dot[][]
}

export interface WayLook {
  width: number
  halo: number
  haloAlpha: number
  guess: { width: number; dash: number[] }
}

export interface Stroke {
  color: string
  width: number
  dash?: number[]
  alpha?: number
}

type Painted = Stroke & { path: Path2D }

export interface Levels {
  of: ReadonlyMap<number, number>
  inks: LevelInk[]
}

interface Voice {
  ink: MapInk
  way: WayLook
  levels: Levels | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bendsOf(piece: Dot[]): Bend[] {
  const middle = (one: Dot, other: Dot): Bend['from'] => ({ x: (one.x + other.x) / 2, y: (one.y + other.y) / 2 })
  return piece.map((over, i) => {
    const [before, after] = [piece[i - 1], piece[i + 1]]
    return { from: before ? middle(before, over) : over, over, to: after ? middle(over, after) : over }
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toTheRight(piece: Dot[], px: number): Dot[] {
  const last = piece.length - 1
  const kept: Dot[] = []
  for (const [i, dot] of piece.entries()) {
    const before = kept.at(-1)
    if (!before || i === last || Math.hypot(dot.x - before.x, dot.y - before.y) >= APART) kept.push(dot)
  }
  if (!px) return kept
  return kept.map((dot, i) => {
    const near = (by: 1 | -1): Dot => {
      let at = i
      while (kept[at + by] && farOf(kept[at] ?? dot, dot) < AROUND) at += by
      return kept[at] ?? dot
    }
    const [one, other] = [near(-1), near(1)]
    const far = farOf(one, other) || 1
    return { ...dot, x: dot.x - ((other.y - one.y) / far) * px, y: dot.y + ((other.x - one.x) / far) * px }
  })
}

const farOf = (one: Dot, other: Dot): number => Math.hypot(one.x - other.x, one.y - other.y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function bendAlong(path: Path2D, piece: Dot[]): void {
  for (const [i, { from, over, to }] of bendsOf(piece).entries()) {
    if (!i) path.moveTo(from.x, from.y)
    path.quadraticCurveTo(over.x, over.y, to.x, to.y)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function endOf(points: { x: number; y: number }[], aside: number): Path2D {
  const dots = points.map((point, id) => ({ ...point, id }))
  const [middle, beside] = [toTheRight(dots, 0), toTheRight(dots, aside)]
  const last = middle.length - 1
  const piece = middle.map((dot, i) => {
    const share = last ? 1 - i / last : 0
    const to = beside[i] ?? dot
    return { ...dot, x: dot.x + (to.x - dot.x) * share, y: dot.y + (to.y - dot.y) * share }
  })
  const path = new Path2D()
  bendAlong(path, piece)
  return path
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function screenLines(
  lines: WayLine[],
  project: (place: Place) => { x: number; y: number },
  isBefore: (place: Place) => boolean,
): ScreenLine[] {
  return lines.map(({ is, places, ids }) => {
    const pieces: Dot[][] = []
    let isDown = false
    for (const [i, place] of places.entries()) {
      const isSeen = isBefore(place)
      if (isSeen && !isDown) pieces.push([])
      if (isSeen) pieces.at(-1)?.push({ ...project(place), id: ids[i] ?? 0 })
      isDown = isSeen
    }
    return { is, pieces }
  })
}

export const wayLook = ({ wayWidth: width, wayEdge, guessWidth, guessDash, guessGap }: MapFine): WayLook => ({
  width,
  halo: width + EDGE,
  haloAlpha: wayEdge / 100,
  guess: { width: guessWidth / 100, dash: [(DASH * guessDash) / 100, (GAP * guessGap) / 100] },
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function guessedStroke(is: 'guess' | 'break', { width, guess }: WayLook, color: string): Stroke {
  const look = is === 'guess' ? guess : BREAK
  return { color, width: width * look.width, dash: look.dash.map((share) => share * width) }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function stroke(
  pen: CanvasRenderingContext2D,
  path: Path2D,
  { color, width, dash = [], alpha = 1 }: Stroke,
): void {
  if (!alpha) return
  pen.globalAlpha *= alpha
  pen.strokeStyle = color
  pen.lineWidth = width
  pen.setLineDash(dash)
  pen.stroke(path)
  pen.setLineDash([])
  pen.globalAlpha /= alpha
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function blink(): number {
  if (reducedMotion()) return BLINK.full
  const wave = (1 + Math.cos((2 * Math.PI * performance.now()) / BLINK.ms)) / 2
  return BLINK.faint + (BLINK.full - BLINK.faint) * wave
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function wayStrokes(lines: ScreenLine[], { ink, way, levels }: Voice): Painted[] {
  const of = (is: ScreenLine['is'][]): ScreenLine[] => lines.filter((line) => is.includes(line.is))
  const measured = of(['gone', 'stop'])
  const path = pathOf(measured)
  const guessed = lines.flatMap((line): Painted[] => {
    if (line.is !== 'straight' && line.is !== 'break') return []
    const isBreak = line.is === 'break'
    const color = isBreak || !levels ? ink.wayQuiet : colorIn(line, levels)
    const look = guessedStroke(isBreak ? 'break' : 'guess', way, color)
    const dashes = pathOf([line])
    return [
      { ...look, color: ink.halo, width: look.width + 2, alpha: way.haloAlpha, path: dashes },
      { ...look, path: dashes },
    ]
  })
  return [
    { path, color: ink.halo, width: way.halo, alpha: way.haloAlpha },
    ...guessed,
    ...(levels ? graded(measured, way.width, levels) : [{ path, color: ink.wayQuiet, width: way.width }]),
  ]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function pathOf(lines: ScreenLine[]): Path2D {
  const path = new Path2D()
  for (const piece of lines.flatMap(({ pieces }) => pieces)) bendAlong(path, piece)
  return path
}

const inkAt = ({ inks }: Levels, share: number): number => Math.min(inks.length - 1, Math.floor(share * inks.length))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function colorIn({ pieces }: ScreenLine, levels: Levels): string {
  const id = pieces[0]?.[0]?.id ?? 0
  return levels.inks[inkAt(levels, levels.of.get(id) ?? 1)]?.color ?? ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function graded(lines: ScreenLine[], width: number, levels: Levels): Painted[] {
  const { of, inks } = levels
  const paths = inks.map(() => new Path2D())
  for (const piece of lines.flatMap(({ pieces }) => pieces)) {
    let level = -1
    for (const { from, over, to } of bendsOf(piece)) {
      const now = inkAt(levels, of.get(over.id) ?? 1)
      if (now !== level) paths[now]?.moveTo(from.x, from.y)
      paths[now]?.quadraticCurveTo(over.x, over.y, to.x, to.y)
      level = now
    }
  }
  return paths.flatMap((path, i) => {
    const look = inks[i]
    return look ? [{ path, color: look.color, width: look.width * width }] : []
  })
}
