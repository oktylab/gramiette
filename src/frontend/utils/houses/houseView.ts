import { DEGREE } from '@/shared/config/system/units'
import { HOUSE_LOOK, HOUSE_SHADE } from '@/frontend/config/houses/houseLook'
import { HOUSE_TINTS } from '@/frontend/config/houses/houseMesh'
import { MAP_HOUSES, type MapTheme } from '@/frontend/config/map/map'
import type { MapFine } from '@/frontend/config/map/mapFine'
import { clamp } from '@/shared/utils/numbers'
import type { HousePart } from '@/frontend/utils/houses/HousePile'
import type { MapSquare } from '@/frontend/utils/map/mapSquare'
import { screenInk } from '@/frontend/utils/map/mapColour'
import type { MapHouseReady } from '@/frontend/services/map/houses/MapHouseStock'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Seen {
  isSeen: boolean
  far: number
  perMetre: number
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function toSun({ sunFrom, sunHeight }: MapFine): number[] {
  const [from, down] = [sunFrom * DEGREE, (90 - sunHeight) * DEGREE]
  return [Math.sin(from) * Math.sin(down), -Math.cos(from) * Math.sin(down), Math.cos(down)]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function raisedBox({ box, ...part }: HousePart, relief: number, tall: number): HousePart {
  const low = box.low * relief
  return { ...part, box: { ...box, low, high: low + (box.high - box.low) * tall } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tileShift(square: MapSquare, { z, x, y }: MapSquare): { x: number; y: number; size: number } {
  const size = 2 ** (z - square.z)
  return { x: square.x * size - x, y: square.y * size - y, size }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function feetIn(
  { parts, foot, across }: MapHouseReady,
  at: { x: number; y: number; size: number },
  wide: number,
  gone: Set<HousePart>,
): MapHouseReady['foot']['parts'] {
  const reach = (HOUSE_SHADE.reachM * wide) / across
  const isIn = (from: number, to: number, start: number): boolean =>
    start + (to + reach) * at.size > 0 && start + (from - reach) * at.size < 1
  return foot.parts.filter((_, i) => {
    const part = parts[i]
    if (!part || gone.has(part)) return false
    const { box } = part
    return isIn(box.west, box.east, at.x) && isIn(box.north, box.south, at.y)
  })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function houseInks(theme: MapTheme, zoom: number, fine: MapFine): number[] {
  const houses = MAP_HOUSES[theme]
  const bright = clamp((houses.bright * fine.houseBright) / 100, 0, 1)
  const [from, wide] = [houses.from + fine.houseHue, (360 * fine.houseRange) / 100]
  const { farZoom, nearZoom, farShare } = HOUSE_LOOK.colour
  const colourful =
    ((houses.colourful * fine.houseColour) / 100) *
    (farShare + (1 - farShare) * clamp((zoom - farZoom) / (nearZoom - farZoom), 0, 1))
  return Array.from({ length: HOUSE_TINTS.count }, (_, i) => {
    const hue = ((from + (wide * i) / HOUSE_TINTS.count) * Math.PI) / 180
    return screenInk(bright, colourful * Math.cos(hue), colourful * Math.sin(hue))
  }).flat()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function seenOf(
  matrix: ArrayLike<number>,
  { box }: HousePart,
  { across, width }: { across: number; width: number },
): Seen {
  const at = (row: number, x: number, y: number, z: number): number =>
    (matrix[row] ?? 0) * x * HOUSE_LOOK.extent +
    (matrix[row + 4] ?? 0) * y * HOUSE_LOOK.extent +
    (matrix[row + 8] ?? 0) * z +
    (matrix[row + 12] ?? 0)
  const corners = [box.west, box.east].flatMap((x) =>
    [box.north, box.south].flatMap((y) =>
      [box.low, box.high].map((z) => ({ x: at(0, x, y, z), y: at(1, x, y, z), w: at(3, x, y, z) })),
    ),
  )
  const isSeen =
    corners.some(({ x, w }) => x > -w) &&
    corners.some(({ x, w }) => x < w) &&
    corners.some(({ y, w }) => y > -w) &&
    corners.some(({ y, w }) => y < w) &&
    corners.some(({ w }) => w > 0)
  const far = Math.max(1, Math.min(...corners.map(({ w }) => w)))
  const wide = Math.hypot(matrix[0] ?? 0, matrix[4] ?? 0) * HOUSE_LOOK.extent
  return { isSeen, far, perMetre: (wide / across) * (width / 2 / far) }
}
