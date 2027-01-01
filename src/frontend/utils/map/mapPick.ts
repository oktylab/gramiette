import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { MAP_HANDLES } from '@/frontend/config/map/mapHandles'
import type { MapDot, MapScreenLine } from './mapScreenLine'
import type { MapMarkBox } from '@/frontend/services/map/line/mapDrawMarks'
import { mapApart } from './mapApart'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface OnScreen {
  boxes: MapMarkBox[]
  lines: MapScreenLine[]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function mapPick({ boxes, lines }: OnScreen, at: UiPoint): number | null {
  const box = boxes.find(({ x, y, width, height }) => {
    const [aside, down] = [Math.max(width / 2, MAP_HANDLES.tapReachPx), Math.max(height / 2, MAP_HANDLES.tapReachPx)]
    return Math.abs(x - at.x) <= aside && Math.abs(y - at.y) <= down
  })
  const dots = lines.flatMap(({ pieces }) => pieces.flatMap(filled))
  return (box ?? nearestOf(dots, at))?.id ?? null
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function nearestOf<T extends UiPoint>(dots: T[], at: UiPoint): T | null {
  let [best, least]: [T | null, number] = [null, MAP_HANDLES.tapReachPx]
  for (const dot of dots) {
    const far = mapApart(dot, at)
    if (far < least) [best, least] = [dot, far]
  }
  return best
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function filled(piece: MapDot[]): MapDot[] {
  return piece.flatMap((dot, i) => {
    const before = piece[i - 1]
    if (!before) return [dot]
    const steps = Math.min(60, Math.ceil(mapApart(dot, before) / MAP_HANDLES.tapReachPx))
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
