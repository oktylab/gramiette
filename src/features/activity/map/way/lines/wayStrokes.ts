import type { MapInk } from '@/config/map'
import type { LevelInk } from '@/features/activity/map/line/levelInks'
import { bendsOf } from './bendsOf'
import type { ScreenLine } from './screenLines'
import { guessedStroke, type Stroke, type WayLook } from './strokes'

export type Painted = Stroke & { path: Path2D }

export interface Levels {
  /** for each place, from 0 to 1 */
  of: ReadonlyMap<number, number>
  inks: LevelInk[]
}

interface Voice {
  ink: MapInk
  way: WayLook
  /** the inks of the line; null for the quiet one all along */
  levels: Levels | null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The lines among them, in the order they are drawn. What was measured is whole, and what nobody knows has gaps. Where the
// phone was not sure there is no line: `drawScatter` has that.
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
  for (const piece of lines.flatMap(({ pieces }) => pieces)) {
    for (const [i, { from, over, to }] of bendsOf(piece).entries()) {
      if (!i) path.moveTo(from.x, from.y)
      path.quadraticCurveTo(over.x, over.y, to.x, to.y)
    }
  }
  return path
}

const inkAt = ({ inks }: Levels, share: number): number => Math.min(inks.length - 1, Math.floor(share * inks.length))

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Dashes have one ink from end to end: that of the place where they begin.
export function colorIn({ pieces }: ScreenLine, levels: Levels): string {
  const id = pieces[0]?.[0]?.id ?? 0
  return levels.inks[inkAt(levels, levels.of.get(id) ?? 1)]?.color ?? ''
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One path for each ink, the lowest first, so that a high part lies over the end of a low one.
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
