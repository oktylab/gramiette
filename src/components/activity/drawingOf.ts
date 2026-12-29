import type { ActivityDetail } from '@/domain/activity'
import { EDGE, SIZE } from './SmallPicture.const'

const ROOM = SIZE - 2 * EDGE

// The way that was gone, as one line; null where there is none.
export function drawingOf(detail: ActivityDetail): string | null {
  if (detail.way !== 'route' || !detail.outline.length) return null
  return `M${detail.outline.map(([x, y]) => `${EDGE + x * ROOM} ${EDGE + y * ROOM}`).join('L')}`
}
