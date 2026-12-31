import type { UiPoint } from '@/frontend/schemas/uiShapes'
import { HOUSE_ROOF } from '@/frontend/config/houses/houseMesh'
import type { HouseGround } from './HouseGround'
import { longOf } from './houseOutline'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface HouseRoof {
  high: number
  east: number
  south: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const roofAt = ({ high, east, south }: HouseRoof, middle: UiPoint, x: number, y: number): number =>
  high + east * (x - middle.x) + south * (y - middle.y)

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function roomOver(
  { x, y, metres, count }: HouseGround,
  level: HouseRoof,
  middle: UiPoint,
): { mean: number; most: number } {
  let [sum, most] = [0, -Infinity]
  for (let i = 0; i < count; i++) {
    const over = (metres[i] ?? 0) - roofAt(level, middle, x[i] ?? 0, y[i] ?? 0)
    sum += over
    most = Math.max(most, over)
  }
  return { mean: sum / count, most }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function leanOver(places: HouseGround, level: number): HouseRoof | null {
  const { x, y, metres, count } = places
  const [meanX, meanY, meanZ] = [meanOf(x, count), meanOf(y, count), places.mean]
  let [xx, xy, yy, xz, yz] = [0, 0, 0, 0, 0]
  for (let i = 0; i < count; i++) {
    const [dx, dy, dz] = [(x[i] ?? 0) - meanX, (y[i] ?? 0) - meanY, (metres[i] ?? 0) - meanZ]
    xx += dx * dx
    xy += dx * dy
    yy += dy * dy
    xz += dx * dz
    yz += dy * dz
  }
  const whole = xx * yy - xy * xy
  if (whole < 1) return null
  const east = (xz * yy - yz * xy) / whole
  const south = (yz * xx - xz * xy) / whole
  const falls = fallOf(places, east, south)
  if (falls <= level) return null
  const share = Math.min(1 - level / falls, HOUSE_ROOF.steepest / longOf(east, south))
  return { high: 0, east: share * east, south: share * south }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function fallOf({ x, y, count }: HouseGround, east: number, south: number): number {
  let [low, high] = [Infinity, -Infinity]
  for (let i = 0; i < count; i++) {
    const at = east * (x[i] ?? 0) + south * (y[i] ?? 0)
    low = Math.min(low, at)
    high = Math.max(high, at)
  }
  return high - low
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function meanOf(values: Float64Array, count: number): number {
  let sum = 0
  for (let i = 0; i < count; i++) sum += values[i] ?? 0
  return sum / count
}
