import type { MarkBox } from '@/features/activity/map/way/marks/marks'
import type { HandleDot } from './pointHandles'
import type { Dot, ScreenLine } from '@/features/activity/map/way/lines/screenLines'

interface Point {
  x: number
  y: number
}

export interface Picked {
  /** the number of a place of the phone; null beside the way */
  id: number | null
  isPoint: boolean
}

interface OnScreen {
  points: HandleDot[]
  boxes: MarkBox[]
  lines: ScreenLine[]
}

// px from the line at which a finger still means it
const REACH = 26

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// What a finger means: a point, else a mark, else the nearest place of the way.
export function pick({ points, boxes, lines }: OnScreen, at: Point): Picked {
  const point = nearestOf(points, at)
  if (point) return { id: point.id, isPoint: true }
  const box = boxes.find(({ x, y, width, height }) => {
    const [aside, down] = [Math.max(width / 2, REACH), Math.max(height / 2, REACH)]
    return Math.abs(x - at.x) <= aside && Math.abs(y - at.y) <= down
  })
  const dots = lines.flatMap(({ pieces }) => pieces.flatMap(filled))
  return { id: (box ?? nearestOf(dots, at))?.id ?? null, isPoint: false }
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
// With a dot every few px, so that the middle of a long straight line can be touched too.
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
