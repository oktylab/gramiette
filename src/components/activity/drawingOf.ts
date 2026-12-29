import type { ActivityDetail } from '@/domain/activity'
import { EDGE, SIZE } from './SmallPicture.const'

const ROOM = SIZE - 2 * EDGE
const GROUND = SIZE - EDGE
// More cannot be told apart, and fewer would be as wide as a wall.
const MOST_COLUMNS = 9
const LEAST_COLUMNS = 3

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// Null where there is nothing to draw.
export function drawingOf(detail: ActivityDetail): string | null {
  switch (detail.way) {
    case 'route':
      return detail.outline.length
        ? `M${detail.outline.map(([x, y]) => `${EDGE + x * ROOM} ${EDGE + y * ROOM}`).join('L')}`
        : null
    case 'pool':
      return detail.lengths ? 'M4 7H28M28 13H4M4 19H28M28 25H12' : null
    case 'gym':
      return columns(detail.exercises.flatMap(({ sets }) => sets.map(({ kg, times }) => kg || times)))
    case 'reps':
      return columns(detail.sets)
    case 'rounds':
      return columns(detail.rounds)
    case 'mill':
      return columns(detail.legs.map(({ kmh }) => kmh))
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function columns(values: number[]): string | null {
  const shown = values.slice(0, MOST_COLUMNS)
  if (!shown.length) return null
  const top = Math.max(...shown, 1)
  const step = ROOM / Math.max(shown.length, LEAST_COLUMNS)
  return shown
    .map((value, i) => {
      const height = Math.max(1, (value / top) * ROOM)
      return `M${(EDGE + step * i + step / 2).toFixed(1)} ${GROUND}V${(GROUND - height).toFixed(1)}`
    })
    .join('')
}
