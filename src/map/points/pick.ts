import type { Dot, ScreenLine } from '@/map/pen/strokes'
import type { MarkBox } from '@/map/way/drawMarks'
import type { Point } from './drawHandles'

const REACH = 26

interface OnScreen {
  boxes: MarkBox[]
  lines: ScreenLine[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function pick({ boxes, lines }: OnScreen, at: Point): number | null {
  const box = boxes.find(({ x, y, width, height }) => {
    const [aside, down] = [Math.max(width / 2, REACH), Math.max(height / 2, REACH)]
    return Math.abs(x - at.x) <= aside && Math.abs(y - at.y) <= down
  })
  const dots = lines.flatMap(({ pieces }) => pieces.flatMap(filled))
  return (box ?? nearestOf(dots, at))?.id ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nearestOf<T extends Point>(dots: T[], { x, y }: Point): T | null {
  let [best, least]: [T | null, number] = [null, REACH]
  for (const dot of dots) {
    const far = Math.hypot(dot.x - x, dot.y - y)
    if (far < least) [best, least] = [dot, far]
  }
  return best
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function filled(piece: Dot[]): Dot[] {
  return piece.flatMap((dot, i) => {
    const before = piece[i - 1]
    if (!before) return [dot]
    const steps = Math.min(60, Math.ceil(Math.hypot(dot.x - before.x, dot.y - before.y) / REACH))
    return Array.from({ length: steps }, (_, step) => {
      const share = (step + 1) / steps
      return {
        id: Math.round(before.id + (dot.id - before.id) * share),
        x: before.x + (dot.x - before.x) * share,
        y: before.y + (dot.y - before.y) * share,
      }
    })
  })
}
