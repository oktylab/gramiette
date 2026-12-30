import { DEGREE } from '@/domain/units'
import { MAP_HOUSES, type MapTheme } from '@/config/map'
import type { MapFine } from '@/config/mapFine'
import { clamp } from '@/domain/numbers'
import type { Program } from '@/map/gl/Program'
import type { Part } from '@/map/houses/mesh/MeshPile'
import { TINTS } from '@/map/houses/mesh/tints'
import type { Square } from '@/page/atlas/tiles/square'
import { screenInk } from '@/rules/map/colour'
import type { Body } from './houseBody'
import type { Ready } from './HouseStock'

export const SETTLED_S = 1.4

const REACH = 9

const [FAR, NEAR] = [14.5, 17]

const CALM = 0.55

const EXTENT = 8192

export interface Drawn {
  body: Body
  first: number
  count: number
  far: number
}

export interface ShownTile {
  values: Record<string, number | number[] | Float32Array>
  drawn: Drawn[]
}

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
export function raisedBox({ box, ...part }: Part, relief: number, tall: number): Part {
  const low = box.low * relief
  return { ...part, box: { ...box, low, high: low + (box.high - box.low) * tall } }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function tileShift(square: Square, { z, x, y }: Square): { x: number; y: number; size: number } {
  const size = 2 ** (z - square.z)
  return { x: square.x * size - x, y: square.y * size - y, size }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function feetIn(
  { parts, foot, across }: Ready,
  at: { x: number; y: number; size: number },
  wide: number,
  gone: Set<Part>,
): Ready['foot']['parts'] {
  const reach = (REACH * wide) / across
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
export function drawHouses(gl: WebGL2RenderingContext, program: Program, shown: ShownTile[]): void {
  gl.disable(gl.BLEND)
  gl.enable(gl.CULL_FACE)
  gl.cullFace(gl.BACK)
  gl.frontFace(gl.CW)
  for (const { values, drawn } of shown) {
    program.use(values)
    for (const { body, first, count } of drawn) {
      gl.bindVertexArray(body.body)
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, first * Uint32Array.BYTES_PER_ELEMENT)
    }
  }
  gl.bindVertexArray(null)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function houseInks(theme: MapTheme, zoom: number, fine: MapFine): number[] {
  const houses = MAP_HOUSES[theme]
  const bright = clamp((houses.bright * fine.houseBright) / 100, 0, 1)
  const [from, wide] = [houses.from + fine.houseHue, (360 * fine.houseRange) / 100]
  const colourful =
    ((houses.colourful * fine.houseColour) / 100) * (CALM + (1 - CALM) * clamp((zoom - FAR) / (NEAR - FAR), 0, 1))
  return Array.from({ length: TINTS }, (_, i) => {
    const hue = ((from + (wide * i) / TINTS) * Math.PI) / 180
    return screenInk(bright, colourful * Math.cos(hue), colourful * Math.sin(hue))
  }).flat()
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function seenOf(
  matrix: ArrayLike<number>,
  { box }: Part,
  { across, width }: { across: number; width: number },
): Seen {
  const at = (row: number, x: number, y: number, z: number): number =>
    (matrix[row] ?? 0) * x * EXTENT +
    (matrix[row + 4] ?? 0) * y * EXTENT +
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
  const wide = Math.hypot(matrix[0] ?? 0, matrix[4] ?? 0) * EXTENT
  return { isSeen, far, perMetre: (wide / across) * (width / 2 / far) }
}
