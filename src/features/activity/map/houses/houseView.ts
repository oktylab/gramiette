import type { Part } from '@/page/map/houseMesh'

const EXTENT = 8192

export interface Seen {
  isSeen: boolean
  /** how far it is from the eye, in the units of the map */
  far: number
  /** px of the screen for each metre there */
  perMetre: number
}

// Where the box around a part of a tile falls on the screen. `matrix` is the one its houses are drawn with.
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
  // the nearest corner says how fine it has to be
  const far = Math.max(1, Math.min(...corners.map(({ w }) => w)))
  const wide = Math.hypot(matrix[0] ?? 0, matrix[4] ?? 0) * EXTENT
  return { isSeen, far, perMetre: (wide / across) * (width / 2 / far) }
}
